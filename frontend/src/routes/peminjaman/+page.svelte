<script lang="ts">
	import { page } from '$app/state';
	import {
		ApiError,
		buatPeminjamanApi,
		getDaftarAnggotaApi,
		getDaftarBukuApi,
		getDaftarPeminjamanApi,
		kembalikanBukuApi,
		type Anggota,
		type Buku,
		type Peminjaman
	} from '#lib/api.ts';
	import { adalahAdmin, auth } from '#lib/auth.svelte.ts';
	import AlertBanner from '#lib/components/AlertBanner.svelte';
	import MapPreview from '#lib/components/MapPreview.svelte';
	import {
		ambilFotoBuktiRak,
		ambilKoordinatGps,
		buatTautanGoogleMaps,
		estimasiUkuranKb
	} from '#lib/native.ts';
	import { validasiPeminjaman } from '#lib/validators.ts';
	import { onMount, tick } from 'svelte';

	let daftarPeminjaman = $state<Peminjaman[]>([]);
	let daftarBuku = $state<Buku[]>([]);
	let daftarAnggota = $state<Anggota[]>([]);

	let memuat = $state(true);
	let galatDaftar = $state('');

	// State form peminjaman baru
	let anggotaId = $state<number | ''>('');
	let bukuId = $state<number | ''>('');
	let lokasiPinjam = $state('');
	let mengambilGpsPinjam = $state(false);
	let galatGpsPinjam = $state('');
	let galatForm = $state<string[]>([]);
	let sedangMengirim = $state(false);
	let formPinjamEl = $state<HTMLDivElement | null>(null);

	// State native <dialog> konfirmasi pengembalian buku (GPS + Kamera Belakang)
	let dialogKembaliEl = $state<HTMLDialogElement | null>(null);
	let targetKembali = $state<Peminjaman | null>(null);
	let lokasiKembali = $state('');
	let buktiKembali = $state('');
	let mengambilGpsKembali = $state(false);
	let mengambilFotoKembali = $state(false);
	let galatModalKembali = $state('');
	let sedangMengembalikan = $state(false);

	// State native <dialog> lihat detail lokasi & bukti foto
	let dialogBuktiEl = $state<HTMLDialogElement | null>(null);
	let transaksiLihatBukti = $state<Peminjaman | null>(null);

	let pesanSukses = $state('');
	let pesanGalat = $state('');

	// Reaktivitas $derived untuk statistik peminjaman & buku berstok > 0
	let jumlahDipinjam = $derived(
		daftarPeminjaman.filter((p) => p.status === 'dipinjam').length
	);
	let jumlahDikembalikan = $derived(
		daftarPeminjaman.filter((p) => p.status === 'dikembalikan').length
	);
	let bukuTersedia = $derived(daftarBuku.filter((b) => b.stok > 0));
	let ukuranFotoKb = $derived(buktiKembali ? estimasiUkuranKb(buktiKembali) : 0);

	// Fallback light-dismiss klik luar dialog untuk browser tanpa HTMLDialogElement.closedBy (Modern Web Guidance)
	function pasangLightDismissFallback(dialog: HTMLDialogElement, onTutup: () => void) {
		if ('closedBy' in HTMLDialogElement.prototype) return () => {};
		let ditekanLuar = false;
		const diluar = (e: PointerEvent) => {
			const r = dialog.getBoundingClientRect();
			return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
		};
		const onDown = (e: PointerEvent) => {
			ditekanLuar = diluar(e);
		};
		const onUp = (e: PointerEvent) => {
			if (ditekanLuar && diluar(e)) {
				onTutup();
			}
			ditekanLuar = false;
		};
		dialog.addEventListener('pointerdown', onDown);
		dialog.addEventListener('pointerup', onUp);
		return () => {
			dialog.removeEventListener('pointerdown', onDown);
			dialog.removeEventListener('pointerup', onUp);
		};
	}

	$effect(() => {
		if (!dialogKembaliEl) return;
		return pasangLightDismissFallback(dialogKembaliEl, tutupModalKembalikan);
	});

	$effect(() => {
		if (!dialogBuktiEl) return;
		return pasangLightDismissFallback(dialogBuktiEl, tutupModalBukti);
	});

	async function muatSemuaData() {
		memuat = true;
		galatDaftar = '';
		try {
			if (adalahAdmin()) {
				const [peminjaman, buku, anggota] = await Promise.all([
					getDaftarPeminjamanApi(),
					getDaftarBukuApi(),
					getDaftarAnggotaApi()
				]);
				daftarPeminjaman = peminjaman;
				daftarBuku = buku;
				daftarAnggota = anggota;
			} else {
				const [peminjaman, buku] = await Promise.all([
					getDaftarPeminjamanApi(),
					getDaftarBukuApi()
				]);
				daftarPeminjaman = peminjaman;
				daftarBuku = buku;
				daftarAnggota = auth.user ? [auth.user] : [];
				if (auth.user && anggotaId === '') {
					anggotaId = auth.user.id;
				}
			}
		} catch (err) {
			galatDaftar = err instanceof ApiError ? err.message : 'Gagal memuat data peminjaman.';
		} finally {
			memuat = false;
		}
	}

	onMount(async () => {
		await muatSemuaData();

		// Pre-select buku bila dibuka melalui tombol "Pinjam Buku" dari Katalog atau Detail Buku
		const paramBukuId = Number(page.url.searchParams.get('bukuId'));
		if (Number.isInteger(paramBukuId) && paramBukuId > 0) {
			const cocok = daftarBuku.find((b) => b.id === paramBukuId && b.stok > 0);
			if (cocok) {
				bukuId = cocok.id;
				if (!adalahAdmin() && auth.user) {
					anggotaId = auth.user.id;
				}
				formPinjamEl?.scrollIntoView({ behavior: 'smooth', block: 'start' });
			}
		}
	});

	async function handleAmbilGpsPinjam() {
		galatGpsPinjam = '';
		mengambilGpsPinjam = true;
		try {
			lokasiPinjam = await ambilKoordinatGps();
		} catch (err) {
			galatGpsPinjam = err instanceof Error ? err.message : 'Gagal mengambil lokasi GPS.';
		} finally {
			mengambilGpsPinjam = false;
		}
	}

	async function handleBuatPeminjaman(event: SubmitEvent) {
		event.preventDefault();
		pesanSukses = '';
		pesanGalat = '';
		galatForm = [];

		const hasilValidasi = validasiPeminjaman(anggotaId, bukuId);
		if (hasilValidasi.length > 0) {
			galatForm = hasilValidasi;
			return;
		}

		sedangMengirim = true;
		try {
			const baru = await buatPeminjamanApi({
				anggotaId: Number(anggotaId),
				bukuId: Number(bukuId),
				lokasiPinjam: lokasiPinjam.trim() ? lokasiPinjam.trim() : null
			});
			daftarPeminjaman = [baru, ...daftarPeminjaman];
			daftarBuku = daftarBuku.map((b) => (b.id === baru.buku.id ? baru.buku : b));
			bukuId = '';
			lokasiPinjam = '';
			galatGpsPinjam = '';
			pesanSukses = `Peminjaman buku "${baru.buku.judul}" berhasil dicatat (stok tersisa: ${baru.buku.stok}).`;
		} catch (err) {
			pesanGalat = err instanceof ApiError ? err.message : 'Gagal mencatat peminjaman.';
		} finally {
			sedangMengirim = false;
		}
	}

	async function bukaModalKembalikan(item: Peminjaman) {
		targetKembali = item;
		lokasiKembali = '';
		buktiKembali = '';
		galatModalKembali = '';
		await tick();
		if (dialogKembaliEl && !dialogKembaliEl.open) {
			dialogKembaliEl.showModal();
		}
	}

	function tutupModalKembalikan() {
		if (sedangMengembalikan) return;
		if (dialogKembaliEl?.open) {
			dialogKembaliEl.close();
		}
		targetKembali = null;
		lokasiKembali = '';
		buktiKembali = '';
		galatModalKembali = '';
	}

	async function bukaModalBukti(item: Peminjaman) {
		transaksiLihatBukti = item;
		await tick();
		if (dialogBuktiEl && !dialogBuktiEl.open) {
			dialogBuktiEl.showModal();
		}
	}

	function tutupModalBukti() {
		if (dialogBuktiEl?.open) {
			dialogBuktiEl.close();
		}
		transaksiLihatBukti = null;
	}

	async function handleAmbilGpsKembali() {
		galatModalKembali = '';
		mengambilGpsKembali = true;
		try {
			lokasiKembali = await ambilKoordinatGps();
		} catch (err) {
			galatModalKembali = err instanceof Error ? err.message : 'Gagal mengambil lokasi GPS.';
		} finally {
			mengambilGpsKembali = false;
		}
	}

	async function handleAmbilFotoBukti() {
		galatModalKembali = '';
		mengambilFotoKembali = true;
		try {
			buktiKembali = await ambilFotoBuktiRak();
		} catch (err) {
			const pesan = err instanceof Error ? err.message : 'Gagal mengambil foto bukti.';
			if (!pesan.toLowerCase().includes('batal')) {
				galatModalKembali = pesan;
			}
		} finally {
			mengambilFotoKembali = false;
		}
	}

	async function handleKonfirmasiKembalikan() {
		if (!targetKembali) return;
		pesanSukses = '';
		pesanGalat = '';
		galatModalKembali = '';
		sedangMengembalikan = true;

		try {
			const diperbarui = await kembalikanBukuApi(targetKembali.id, {
				lokasiKembali: lokasiKembali.trim() ? lokasiKembali.trim() : null,
				buktiKembali: buktiKembali || null
			});
			daftarPeminjaman = daftarPeminjaman.map((p) =>
				p.id === diperbarui.id ? diperbarui : p
			);
			daftarBuku = daftarBuku.map((b) =>
				b.id === diperbarui.buku.id ? diperbarui.buku : b
			);
			if (dialogKembaliEl?.open) {
				dialogKembaliEl.close();
			}
			targetKembali = null;
			lokasiKembali = '';
			buktiKembali = '';
			pesanSukses = `Buku "${diperbarui.buku.judul}" berhasil dikembalikan (stok sekarang: ${diperbarui.buku.stok}).`;
		} catch (err) {
			galatModalKembali = err instanceof ApiError ? err.message : 'Gagal mengembalikan buku.';
		} finally {
			sedangMengembalikan = false;
		}
	}

	function formatTanggal(nilai: string | null): string {
		if (!nilai) return '-';
		return new Date(nilai).toLocaleDateString('id-ID', {
			day: '2-digit',
			month: 'short',
			year: 'numeric'
		});
	}
</script>

<section>
	<div class="card-header">
		<div>
			<h1>{adalahAdmin() ? 'Manajemen Peminjaman' : 'Peminjaman Buku Saya'}</h1>
			<p class="muted">
				Catat peminjaman dan pengembalian buku dilengkapi koordinat GPS serta foto bukti buku di rak.
			</p>
		</div>
		<button type="button" class="btn btn-secondary" onclick={muatSemuaData} disabled={memuat}>
			{memuat ? 'Memuat...' : 'Muat Ulang'}
		</button>
	</div>

	<div class="stats-grid">
		<div class="stat-box">
			<div class="stat-label">Total Transaksi</div>
			<div class="stat-value">{daftarPeminjaman.length}</div>
		</div>
		<div class="stat-box">
			<div class="stat-label">Sedang Dipinjam</div>
			<div class="stat-value">{jumlahDipinjam}</div>
		</div>
		<div class="stat-box">
			<div class="stat-label">Sudah Dikembalikan</div>
			<div class="stat-value">{jumlahDikembalikan}</div>
		</div>
	</div>

	<AlertBanner jenis="sukses" pesan={pesanSukses} onTutup={() => (pesanSukses = '')} />
	<AlertBanner jenis="galat" pesan={pesanGalat} onTutup={() => (pesanGalat = '')} />

	<div class="card" bind:this={formPinjamEl}>
		<h2>Buat Peminjaman Baru</h2>

		<AlertBanner jenis="galat" daftarGalat={galatForm} onTutup={() => (galatForm = [])} />
		<AlertBanner jenis="galat" pesan={galatGpsPinjam} onTutup={() => (galatGpsPinjam = '')} />

		<form onsubmit={handleBuatPeminjaman} novalidate>
			<div class="form-row">
				<div class="form-group">
					<label for="anggotaId">Anggota Peminjam</label>
					<select
						id="anggotaId"
						bind:value={anggotaId}
						disabled={sedangMengirim || !adalahAdmin()}
					>
						<option value="">-- Pilih Anggota --</option>
						{#each daftarAnggota as a (a.id)}
							<option value={a.id}>{a.nama} ({a.email})</option>
						{/each}
					</select>
				</div>

				<div class="form-group">
					<label for="bukuId">Buku (Stok Tersedia)</label>
					<select id="bukuId" bind:value={bukuId} disabled={sedangMengirim}>
						<option value="">-- Pilih Buku --</option>
						{#each bukuTersedia as b (b.id)}
							<option value={b.id}>{b.judul} — stok: {b.stok}</option>
						{/each}
					</select>
				</div>
			</div>

			<div class="panel-native">
				<div class="panel-native-baris">
					<div>
						<span class="label-native">Lokasi GPS Peminjaman (Opsional)</span>
						<div class="muted">Mencatat titik koordinat saat buku dipinjam.</div>
					</div>
					<div class="aksi-grup">
						<button
							type="button"
							class="btn btn-secondary btn-sm"
							onclick={handleAmbilGpsPinjam}
							disabled={mengambilGpsPinjam || sedangMengirim}
						>
							{mengambilGpsPinjam ? 'Mengambil GPS...' : 'Ambil Lokasi GPS'}
						</button>
						{#if lokasiPinjam}
							<button
								type="button"
								class="btn btn-secondary btn-sm"
								onclick={() => (lokasiPinjam = '')}
								disabled={sedangMengirim}
							>
								Reset
							</button>
						{/if}
					</div>
				</div>

				{#if lokasiPinjam}
					<MapPreview koordinat={lokasiPinjam} label="GPS Pinjam" tinggi={200} />
				{/if}
			</div>

			<button type="submit" class="btn btn-dark" disabled={sedangMengirim || memuat}>
				{sedangMengirim ? 'Memproses...' : 'Pinjam Buku'}
			</button>
		</form>
	</div>

	<div class="card">
		<h2>Daftar Peminjaman</h2>

		{#if memuat}
			<p class="muted">Sedang memuat data peminjaman...</p>
		{:else if galatDaftar}
			<AlertBanner jenis="galat" pesan={galatDaftar} />
		{:else if daftarPeminjaman.length === 0}
			<p class="muted">Belum ada transaksi peminjaman.</p>
		{:else}
			<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
			<div
				class="table-wrap table-responsive"
				tabindex="0"
				role="region"
				aria-label="Daftar transaksi peminjaman"
			>
				<table>
					<thead>
						<tr>
							<th>ID</th>
							<th>Peminjam</th>
							<th>Buku</th>
							<th>Tanggal</th>
							<th>Lokasi &amp; Bukti</th>
							<th>Status</th>
							<th>Aksi</th>
						</tr>
					</thead>
					<tbody>
						{#each daftarPeminjaman as item (item.id)}
							<tr>
								<td data-label="ID"><span class="cell-val">#{item.id}</span></td>
								<td data-label="Peminjam"><span class="cell-val">{item.anggota.nama}</span></td>
								<td data-label="Buku">
									<div class="cell-val">
										<strong>{item.buku.judul}</strong>
										<div class="muted">Stok saat ini: {item.buku.stok}</div>
									</div>
								</td>
								<td data-label="Tanggal">
									<div class="cell-val">
										<div>Pinjam: {formatTanggal(item.tanggalPinjam)}</div>
										<div class="muted">Kembali: {formatTanggal(item.tanggalKembali)}</div>
									</div>
								</td>
								<td data-label="Lokasi & Bukti">
									<div class="meta-native cell-val">
										{#if item.lokasiPinjam}
											<a
												href={buatTautanGoogleMaps(item.lokasiPinjam)}
												target="_blank"
												rel="noopener noreferrer"
												class="badge badge-info tautan-badge"
												title="Koordinat Pinjam: {item.lokasiPinjam}"
											>
												GPS Pinjam ↗
											</a>
										{/if}
										{#if item.lokasiKembali}
											<a
												href={buatTautanGoogleMaps(item.lokasiKembali)}
												target="_blank"
												rel="noopener noreferrer"
												class="badge badge-sukses tautan-badge"
												title="Koordinat Kembali: {item.lokasiKembali}"
											>
												GPS Kembali ↗
											</a>
										{/if}
										{#if item.buktiKembali}
											<button
												type="button"
												class="tombol-thumb"
												onclick={() => bukaModalBukti(item)}
												title="Lihat foto bukti pengembalian di rak"
											>
												<img
													src={item.buktiKembali}
													alt="Bukti pengembalian buku {item.buku.judul}"
													class="thumb-mini"
												/>
												<span>Bukti Rak</span>
											</button>
										{:else if item.lokasiPinjam || item.lokasiKembali}
											<button
												type="button"
												class="btn btn-secondary btn-sm"
												onclick={() => bukaModalBukti(item)}
											>
												Detail Peta
											</button>
										{/if}
										{#if !item.lokasiPinjam && !item.lokasiKembali && !item.buktiKembali}
											<span class="muted">-</span>
										{/if}
									</div>
								</td>
								<td data-label="Status">
									<span
										class="badge {item.status === 'dipinjam'
											? 'badge-peringatan'
											: 'badge-sukses'}"
									>
										{item.status}
									</span>
								</td>
								<td data-label="Aksi">
									{#if item.status === 'dipinjam'}
										<button
											type="button"
											class="btn btn-sm"
											onclick={() => bukaModalKembalikan(item)}
										>
											Kembalikan
										</button>
									{:else}
										<span class="muted">Selesai</span>
									{/if}
								</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		{/if}
	</div>
</section>

<!-- Native <dialog> Konfirmasi Pengembalian Buku (Modern Web Guidance) -->
<dialog
	bind:this={dialogKembaliEl}
	class="modal-native"
	aria-labelledby="judul-modal-kembali"
	{...({ closedby: 'any' } as Record<string, string>)}
	oncancel={(e) => {
		if (sedangMengembalikan) e.preventDefault();
	}}
	onclose={() => {
		if (!sedangMengembalikan) {
			targetKembali = null;
			lokasiKembali = '';
			buktiKembali = '';
			galatModalKembali = '';
		}
	}}
>
	{#if targetKembali}
		<div class="modal-body">
			<div class="card-header">
				<h1 id="judul-modal-kembali" class="modal-title">Konfirmasi Pengembalian Buku</h1>
				<button
					type="button"
					class="btn btn-secondary btn-sm"
					onclick={tutupModalKembalikan}
					disabled={sedangMengembalikan}
				>
					Tutup
				</button>
			</div>

			<p class="ringkasan-kembali">
				Mengembalikan buku <strong>{targetKembali.buku.judul}</strong> atas nama
				<strong>{targetKembali.anggota.nama}</strong>.
			</p>

			<AlertBanner
				jenis="galat"
				pesan={galatModalKembali}
				onTutup={() => (galatModalKembali = '')}
			/>

			<div class="panel-native">
				<div class="panel-native-baris">
					<div>
						<span class="label-native">1. Lokasi GPS Pengembalian</span>
						<div class="muted">Ambil koordinat perangkat saat berada di perpustakaan.</div>
					</div>
					<button
						type="button"
						class="btn btn-secondary btn-sm"
						onclick={handleAmbilGpsKembali}
						disabled={mengambilGpsKembali || sedangMengembalikan}
					>
						{mengambilGpsKembali ? 'Mengambil GPS...' : 'Ambil Lokasi GPS'}
					</button>
				</div>

				{#if lokasiKembali}
					<MapPreview koordinat={lokasiKembali} label="GPS Kembali" tinggi={200} />
				{/if}
			</div>

			<div class="panel-native">
				<div class="panel-native-baris">
					<div>
						<span class="label-native">2. Foto Bukti Buku di Rak (Kamera Belakang)</span>
						<div class="muted">Ambil foto buku setelah diletakkan kembali di rak perpustakaan.</div>
					</div>
					<div class="aksi-grup">
						<button
							type="button"
							class="btn btn-secondary btn-sm"
							onclick={handleAmbilFotoBukti}
							disabled={mengambilFotoKembali || sedangMengembalikan}
						>
							{mengambilFotoKembali
								? 'Membuka Kamera...'
								: buktiKembali
									? 'Foto Ulang'
									: 'Ambil Foto Rak'}
						</button>
						{#if buktiKembali}
							<button
								type="button"
								class="btn btn-secondary btn-sm"
								onclick={() => (buktiKembali = '')}
								disabled={sedangMengembalikan}
							>
								Hapus
							</button>
						{/if}
					</div>
				</div>

				{#if buktiKembali}
					<div class="preview-bungkus">
						<img src={buktiKembali} alt="Preview bukti buku di rak" class="preview-gambar" />
						<div class="muted">JPEG terkompresi (~{ukuranFotoKb} KB, lebar maks 800px)</div>
					</div>
				{/if}
			</div>

			<div class="modal-aksi">
				<button
					type="button"
					class="btn btn-secondary"
					onclick={tutupModalKembalikan}
					disabled={sedangMengembalikan}
				>
					Batal
				</button>
				<button
					type="button"
					class="btn btn-dark"
					onclick={handleKonfirmasiKembalikan}
					disabled={sedangMengembalikan || mengambilGpsKembali || mengambilFotoKembali}
				>
					{sedangMengembalikan ? 'Menyimpan...' : 'Konfirmasi Kembalikan'}
				</button>
			</div>
		</div>
	{/if}
</dialog>

<!-- Native <dialog> Detail Bukti Foto & Peta Lokasi Transaksi -->
<dialog
	bind:this={dialogBuktiEl}
	class="modal-native"
	aria-labelledby="judul-modal-bukti"
	{...({ closedby: 'any' } as Record<string, string>)}
	onclose={() => {
		transaksiLihatBukti = null;
	}}
>
	{#if transaksiLihatBukti}
		<div class="modal-body">
			<div class="card-header">
				<h1 id="judul-modal-bukti" class="modal-title">
					Detail Transaksi #{transaksiLihatBukti.id}
				</h1>
				<button type="button" class="btn btn-secondary btn-sm" onclick={tutupModalBukti}>
					Tutup
				</button>
			</div>

			<p class="ringkasan-kembali">
				<strong>{transaksiLihatBukti.buku.judul}</strong> — peminjam
				<strong>{transaksiLihatBukti.anggota.nama}</strong>.
			</p>

			{#if transaksiLihatBukti.lokasiPinjam}
				<MapPreview koordinat={transaksiLihatBukti.lokasiPinjam} label="GPS Pinjam" tinggi={200} />
			{/if}

			{#if transaksiLihatBukti.lokasiKembali}
				<MapPreview
					koordinat={transaksiLihatBukti.lokasiKembali}
					label="GPS Kembali"
					tinggi={200}
				/>
			{/if}

			{#if transaksiLihatBukti.buktiKembali}
				<div class="preview-bungkus">
					<img
						src={transaksiLihatBukti.buktiKembali}
						alt="Foto bukti pengembalian buku {transaksiLihatBukti.buku.judul}"
						class="preview-gambar-penuh"
					/>
					<div class="muted" style="margin-top: 0.35rem;">
						Foto bukti pengembalian di rak ({formatTanggal(transaksiLihatBukti.tanggalKembali)})
					</div>
				</div>
			{/if}
		</div>
	{/if}
</dialog>

<style>
	.panel-native {
		background: var(--bg-subtle);
		border: 1px solid var(--border);
		border-radius: 10px;
		padding: 0.9rem;
		margin-bottom: 0.95rem;
	}

	.panel-native-baris {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 0.75rem;
		flex-wrap: wrap;
	}

	.label-native {
		font-weight: 600;
		font-size: 0.9rem;
		display: block;
		color: var(--ink-hero);
	}

	.meta-native {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.35rem;
	}

	.tautan-badge {
		text-decoration: none;
	}

	.tautan-badge:hover {
		text-decoration: underline;
	}

	.tombol-thumb {
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
		background: var(--surface-tint);
		border: 1px solid #c7d2fe;
		border-radius: 8px;
		padding: 0.22rem 0.55rem;
		font-size: 0.8rem;
		font-weight: 600;
		color: var(--ink-hero);
		cursor: pointer;
	}

	.tombol-thumb:hover {
		background: #e0e7ff;
	}

	.thumb-mini {
		width: 26px;
		height: 26px;
		object-fit: cover;
		border-radius: 4px;
	}

	.ringkasan-kembali {
		margin-top: 0;
		margin-bottom: 0.9rem;
		font-size: 0.94rem;
	}

	.preview-bungkus {
		margin-top: 0.85rem;
		text-align: center;
	}

	.preview-gambar {
		max-width: 100%;
		max-height: 220px;
		border-radius: 8px;
		border: 1px solid var(--border);
		object-fit: contain;
		background: #0f172a;
	}

	.preview-gambar-penuh {
		max-width: 100%;
		max-height: 55vh;
		border-radius: 8px;
		border: 1px solid var(--border);
		object-fit: contain;
		background: #0f172a;
	}

	.modal-aksi {
		display: flex;
		justify-content: flex-end;
		gap: 0.5rem;
		margin-top: 1rem;
		flex-wrap: wrap;
	}
</style>
