<script lang="ts">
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
	import {
		ambilFotoBuktiRak,
		ambilKoordinatGps,
		buatTautanGoogleMaps,
		estimasiUkuranKb
	} from '#lib/native.ts';
	import { validasiPeminjaman } from '#lib/validators.ts';
	import { onMount } from 'svelte';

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

	// State panel/modal konfirmasi pengembalian buku (GPS + Kamera Belakang)
	let targetKembali = $state<Peminjaman | null>(null);
	let lokasiKembali = $state('');
	let buktiKembali = $state('');
	let mengambilGpsKembali = $state(false);
	let mengambilFotoKembali = $state(false);
	let galatModalKembali = $state('');
	let sedangMengembalikan = $state(false);

	// State modal lihat bukti foto pengembalian pada tabel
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

	onMount(() => {
		muatSemuaData();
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

	function bukaModalKembalikan(item: Peminjaman) {
		targetKembali = item;
		lokasiKembali = '';
		buktiKembali = '';
		galatModalKembali = '';
	}

	function tutupModalKembalikan() {
		if (sedangMengembalikan) return;
		targetKembali = null;
		lokasiKembali = '';
		buktiKembali = '';
		galatModalKembali = '';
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

	<div class="card">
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
					<div class="info-koordinat">
						<span class="badge badge-info">GPS: {lokasiPinjam}</span>
						<a
							href={buatTautanGoogleMaps(lokasiPinjam)}
							target="_blank"
							rel="noopener noreferrer"
							class="tautan-peta"
						>
							Buka di Google Maps ↗
						</a>
					</div>
				{/if}
			</div>

			<button type="submit" class="btn" disabled={sedangMengirim || memuat}>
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
			<div class="table-wrap">
				<table>
					<thead>
						<tr>
							<th>ID</th>
							<th>Peminjam</th>
							<th>Buku</th>
							<th>Tgl Pinjam / Kembali</th>
							<th>Lokasi &amp; Bukti</th>
							<th>Status</th>
							<th>Aksi</th>
						</tr>
					</thead>
					<tbody>
						{#each daftarPeminjaman as item (item.id)}
							<tr>
								<td>{item.id}</td>
								<td>{item.anggota.nama}</td>
								<td>
									<strong>{item.buku.judul}</strong>
									<div class="muted">Stok saat ini: {item.buku.stok}</div>
								</td>
								<td>
									<div>Pinjam: {formatTanggal(item.tanggalPinjam)}</div>
									<div class="muted">Kembali: {formatTanggal(item.tanggalKembali)}</div>
								</td>
								<td>
									<div class="meta-native">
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
												onclick={() => (transaksiLihatBukti = item)}
												title="Lihat foto bukti pengembalian di rak"
											>
												<img
													src={item.buktiKembali}
													alt="Bukti pengembalian buku {item.buku.judul}"
													class="thumb-mini"
												/>
												<span>Bukti Rak</span>
											</button>
										{/if}
										{#if !item.lokasiPinjam && !item.lokasiKembali && !item.buktiKembali}
											<span class="muted">-</span>
										{/if}
									</div>
								</td>
								<td>
									<span
										class="badge {item.status === 'dipinjam'
											? 'badge-peringatan'
											: 'badge-sukses'}"
									>
										{item.status}
									</span>
								</td>
								<td>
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

{#if targetKembali}
	<div
		class="modal-backdrop"
		role="presentation"
		onclick={(e) => {
			if (e.target === e.currentTarget) tutupModalKembalikan();
		}}
	>
		<div class="modal-kartu" role="dialog" aria-modal="true" aria-labelledby="judul-modal-kembali">
			<div class="card-header">
				<h2 id="judul-modal-kembali">Konfirmasi Pengembalian Buku</h2>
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
					<div class="info-koordinat">
						<span class="badge badge-sukses">GPS: {lokasiKembali}</span>
						<a
							href={buatTautanGoogleMaps(lokasiKembali)}
							target="_blank"
							rel="noopener noreferrer"
							class="tautan-peta"
						>
							Buka di Google Maps ↗
						</a>
					</div>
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
					class="btn"
					onclick={handleKonfirmasiKembalikan}
					disabled={sedangMengembalikan || mengambilGpsKembali || mengambilFotoKembali}
				>
					{sedangMengembalikan ? 'Menyimpan...' : 'Konfirmasi Kembalikan'}
				</button>
			</div>
		</div>
	</div>
{/if}

{#if transaksiLihatBukti && transaksiLihatBukti.buktiKembali}
	<div
		class="modal-backdrop"
		role="presentation"
		onclick={(e) => {
			if (e.target === e.currentTarget) transaksiLihatBukti = null;
		}}
	>
		<div class="modal-kartu" role="dialog" aria-modal="true" aria-labelledby="judul-modal-bukti">
			<div class="card-header">
				<h2 id="judul-modal-bukti">Bukti Pengembalian Buku #{transaksiLihatBukti.id}</h2>
				<button
					type="button"
					class="btn btn-secondary btn-sm"
					onclick={() => (transaksiLihatBukti = null)}
				>
					Tutup
				</button>
			</div>

			<p class="ringkasan-kembali">
				<strong>{transaksiLihatBukti.buku.judul}</strong> — dikembalikan oleh
				<strong>{transaksiLihatBukti.anggota.nama}</strong> pada
				{formatTanggal(transaksiLihatBukti.tanggalKembali)}.
			</p>

			{#if transaksiLihatBukti.lokasiKembali}
				<div class="info-koordinat" style="margin-bottom: 0.75rem;">
					<span class="badge badge-sukses">GPS Kembali: {transaksiLihatBukti.lokasiKembali}</span>
					<a
						href={buatTautanGoogleMaps(transaksiLihatBukti.lokasiKembali)}
						target="_blank"
						rel="noopener noreferrer"
						class="tautan-peta"
					>
						Buka di Google Maps ↗
					</a>
				</div>
			{/if}

			<div class="preview-bungkus">
				<img
					src={transaksiLihatBukti.buktiKembali}
					alt="Foto bukti pengembalian buku {transaksiLihatBukti.buku.judul}"
					class="preview-gambar-penuh"
				/>
			</div>
		</div>
	</div>
{/if}

<style>
	.panel-native {
		background: #f8fafc;
		border: 1px solid var(--border);
		border-radius: 6px;
		padding: 0.85rem;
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
	}

	.info-koordinat {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		flex-wrap: wrap;
		margin-top: 0.6rem;
	}

	.tautan-peta {
		font-size: 0.85rem;
		font-weight: 600;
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
		background: #f1f5f9;
		border: 1px solid var(--border);
		border-radius: 6px;
		padding: 0.18rem 0.45rem;
		font-size: 0.78rem;
		font-weight: 600;
		color: var(--text);
		cursor: pointer;
	}

	.tombol-thumb:hover {
		background: #e2e8f0;
	}

	.thumb-mini {
		width: 24px;
		height: 24px;
		object-fit: cover;
		border-radius: 4px;
	}

	.modal-backdrop {
		position: fixed;
		inset: 0;
		background: rgba(15, 23, 42, 0.55);
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 1rem;
		z-index: 50;
		overflow-y: auto;
	}

	.modal-kartu {
		background: var(--surface);
		border-radius: var(--radius);
		border: 1px solid var(--border);
		width: 100%;
		max-width: 540px;
		max-height: 90vh;
		overflow-y: auto;
		padding: 1.25rem;
		box-shadow: 0 16px 36px rgba(15, 23, 42, 0.22);
	}

	.ringkasan-kembali {
		margin-top: 0;
		margin-bottom: 0.9rem;
		font-size: 0.93rem;
	}

	.preview-bungkus {
		margin-top: 0.75rem;
		text-align: center;
	}

	.preview-gambar {
		max-width: 100%;
		max-height: 220px;
		border-radius: 6px;
		border: 1px solid var(--border);
		object-fit: contain;
		background: #0f172a;
	}

	.preview-gambar-penuh {
		max-width: 100%;
		max-height: 60vh;
		border-radius: 6px;
		border: 1px solid var(--border);
		object-fit: contain;
		background: #0f172a;
	}

	.modal-aksi {
		display: flex;
		justify-content: flex-end;
		gap: 0.5rem;
		margin-top: 1rem;
	}
</style>
