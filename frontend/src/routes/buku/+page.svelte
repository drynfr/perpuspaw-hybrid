<script lang="ts">
	import { page } from '$app/state';
	import {
		ApiError,
		getDaftarBukuApi,
		hapusBukuApi,
		tambahBukuApi,
		ubahBukuApi,
		type Buku
	} from '#lib/api.ts';
	import { adalahAdmin } from '#lib/auth.svelte.ts';
	import AlertBanner from '#lib/components/AlertBanner.svelte';
	import BookCover from '#lib/components/BookCover.svelte';
	import BukuForm from '#lib/components/BukuForm.svelte';
	import { onMount } from 'svelte';

	let daftarBuku = $state<Buku[]>([]);
	let memuat = $state(true);
	let galatDaftar = $state('');

	let kataKunci = $state('');
	let modeTampilan = $state<'kartu' | 'tabel'>('kartu');
	let bukuEdit = $state<Buku | null>(null);
	let sedangMengirim = $state(false);
	let sedangMenghapus = $state<number | null>(null);

	let pesanSukses = $state('');
	let pesanGalat = $state('');

	let formWrapperEl = $state<HTMLDivElement | null>(null);
	let sorotKey = $state(0);

	const PER_HALAMAN = 12;
	let halamanSaatIni = $state(1);

	// Reaktivitas $derived untuk pencarian instan dan ringkasan statistik
	let bukuTersaring = $derived.by(() => {
		const kunci = kataKunci.trim().toLowerCase();
		if (!kunci) return daftarBuku;
		return daftarBuku.filter(
			(b) =>
				b.judul.toLowerCase().includes(kunci) ||
				b.penulis.toLowerCase().includes(kunci) ||
				b.isbn.toLowerCase().includes(kunci)
		);
	});

	let totalJudul = $derived(daftarBuku.length);
	let totalStok = $derived(daftarBuku.reduce((jumlah, b) => jumlah + b.stok, 0));
	let jumlahTampil = $derived(bukuTersaring.length);

	let totalHalaman = $derived(Math.max(1, Math.ceil(bukuTersaring.length / PER_HALAMAN)));
	let bukuHalamanIni = $derived.by(() => {
		const mulai = (halamanSaatIni - 1) * PER_HALAMAN;
		return bukuTersaring.slice(mulai, mulai + PER_HALAMAN);
	});
	let daftarNomorHalaman = $derived(
		Array.from({ length: totalHalaman }, (_, idx) => idx + 1)
	);

	// Reset ke halaman 1 saat kata kunci pencarian berubah
	$effect(() => {
		kataKunci;
		halamanSaatIni = 1;
	});

	$effect(() => {
		if (halamanSaatIni > totalHalaman) {
			halamanSaatIni = totalHalaman;
		}
	});

	function mulaiEdit(buku: Buku) {
		bukuEdit = buku;
		sorotKey += 1;
		formWrapperEl?.scrollIntoView({ behavior: 'smooth', block: 'start' });
	}

	async function muatBuku() {
		memuat = true;
		galatDaftar = '';
		try {
			daftarBuku = await getDaftarBukuApi();
		} catch (err) {
			galatDaftar = err instanceof ApiError ? err.message : 'Gagal memuat daftar buku.';
		} finally {
			memuat = false;
		}
	}

	onMount(() => {
		const qAwal = page.url.searchParams.get('q');
		if (qAwal) {
			kataKunci = qAwal;
		}
		muatBuku();
	});

	async function handleSimpanBuku(data: {
		judul: string;
		penulis: string;
		isbn: string;
		stok: number;
	}) {
		pesanSukses = '';
		pesanGalat = '';
		sedangMengirim = true;

		try {
			if (bukuEdit) {
				const diperbarui = await ubahBukuApi(bukuEdit.id, data);
				daftarBuku = daftarBuku.map((b) => (b.id === diperbarui.id ? diperbarui : b));
				pesanSukses = `Buku "${diperbarui.judul}" berhasil diperbarui.`;
				bukuEdit = null;
			} else {
				const baru = await tambahBukuApi(data);
				daftarBuku = [...daftarBuku, baru];
				pesanSukses = `Buku "${baru.judul}" berhasil ditambahkan.`;
			}
		} catch (err) {
			pesanGalat = err instanceof ApiError ? err.message : 'Gagal menyimpan data buku.';
		} finally {
			sedangMengirim = false;
		}
	}

	async function handleHapusBuku(buku: Buku) {
		if (!confirm(`Yakin ingin menghapus buku "${buku.judul}"?`)) return;

		pesanSukses = '';
		pesanGalat = '';
		sedangMenghapus = buku.id;

		try {
			await hapusBukuApi(buku.id);
			daftarBuku = daftarBuku.filter((b) => b.id !== buku.id);
			if (bukuEdit?.id === buku.id) {
				bukuEdit = null;
			}
			pesanSukses = `Buku "${buku.judul}" berhasil dihapus.`;
		} catch (err) {
			pesanGalat = err instanceof ApiError ? err.message : 'Gagal menghapus buku.';
		} finally {
			sedangMenghapus = null;
		}
	}
</script>

<section>
	<div class="card-header">
		<div>
			<h1>Katalog Buku</h1>
			<p class="muted">
				{adalahAdmin()
					? 'Kelola inventaris koleksi buku perpustakaan.'
					: 'Jelajahi koleksi buku dan pinjam langsung dari katalog.'}
			</p>
		</div>
		<button type="button" class="btn btn-secondary" onclick={muatBuku} disabled={memuat}>
			{memuat ? 'Memuat...' : 'Muat Ulang'}
		</button>
	</div>

	<div class="stats-grid">
		<div class="stat-box">
			<div class="stat-label">Total Judul Buku</div>
			<div class="stat-value">{totalJudul}</div>
		</div>
		<div class="stat-box">
			<div class="stat-label">Total Stok Tersedia</div>
			<div class="stat-value">{totalStok}</div>
		</div>
		<div class="stat-box">
			<div class="stat-label">Hasil Pencarian</div>
			<div class="stat-value">{jumlahTampil}</div>
		</div>
	</div>

	<AlertBanner jenis="sukses" pesan={pesanSukses} onTutup={() => (pesanSukses = '')} />
	<AlertBanner jenis="galat" pesan={pesanGalat} onTutup={() => (pesanGalat = '')} />

	{#if adalahAdmin()}
		<div bind:this={formWrapperEl}>
			<BukuForm
				{bukuEdit}
				{sedangMengirim}
				{sorotKey}
				onSimpan={handleSimpanBuku}
				onBatal={() => (bukuEdit = null)}
			/>
		</div>
	{/if}

	<div class="card">
		<div class="card-header">
			<h2>Daftar Buku</h2>
			<div class="toolbar-katalog">
				<div class="cari-box">
					<input
						type="search"
						placeholder="Cari judul, penulis, atau ISBN..."
						bind:value={kataKunci}
						aria-label="Cari buku"
					/>
				</div>
				{#if adalahAdmin()}
					<div class="aksi-grup" role="group" aria-label="Pilih mode tampilan">
						<button
							type="button"
							class="btn btn-sm {modeTampilan === 'kartu' ? '' : 'btn-secondary'}"
							onclick={() => (modeTampilan = 'kartu')}
						>
							Kartu
						</button>
						<button
							type="button"
							class="btn btn-sm {modeTampilan === 'tabel' ? '' : 'btn-secondary'}"
							onclick={() => (modeTampilan = 'tabel')}
						>
							Tabel
						</button>
					</div>
				{/if}
			</div>
		</div>

		{#if memuat}
			<p class="muted">Sedang memuat daftar buku...</p>
		{:else if galatDaftar}
			<AlertBanner jenis="galat" pesan={galatDaftar} />
		{:else if bukuTersaring.length === 0}
			<p class="muted">
				{kataKunci.trim() ? 'Tidak ada buku yang cocok dengan kata kunci.' : 'Belum ada data buku.'}
			</p>
		{:else if modeTampilan === 'kartu' || !adalahAdmin()}
			<div class="katalog-grid">
				{#each bukuHalamanIni as buku (buku.id)}
					<article class="buku-kartu">
						<BookCover id={buku.id} judul={buku.judul} penulis={buku.penulis} stok={buku.stok} />
						<div class="buku-kartu-isi">
							<h3>{buku.judul}</h3>
							<p class="penulis-teks">{buku.penulis}</p>
							<p class="isbn-teks">ISBN: <code>{buku.isbn}</code></p>
						</div>
						<div class="buku-kartu-aksi">
							{#if buku.stok > 0}
								<a href="/peminjaman?bukuId={buku.id}" class="btn btn-dark btn-sm aksi-utama">
									Pinjam Buku
								</a>
							{:else}
								<button type="button" class="btn btn-secondary btn-sm aksi-utama" disabled>
									Stok Habis
								</button>
							{/if}
							<a href="/buku/{buku.id}" class="btn btn-secondary btn-sm">Detail</a>
							{#if adalahAdmin()}
								<button
									type="button"
									class="btn btn-secondary btn-sm"
									onclick={() => mulaiEdit(buku)}
								>
									Ubah
								</button>
								<button
									type="button"
									class="btn btn-danger btn-sm"
									disabled={sedangMenghapus === buku.id}
									onclick={() => handleHapusBuku(buku)}
								>
									{sedangMenghapus === buku.id ? '...' : 'Hapus'}
								</button>
							{/if}
						</div>
					</article>
				{/each}
			</div>
		{:else}
			<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
			<div class="table-wrap table-responsive" tabindex="0" role="region" aria-label="Tabel daftar buku">
				<table>
					<thead>
						<tr>
							<th>ID</th>
							<th>Judul</th>
							<th>Penulis</th>
							<th>ISBN</th>
							<th>Stok</th>
							<th>Aksi</th>
						</tr>
					</thead>
					<tbody>
						{#each bukuHalamanIni as buku (buku.id)}
							<tr>
								<td data-label="ID"><span class="cell-val">{buku.id}</span></td>
								<td data-label="Judul"><strong class="cell-val">{buku.judul}</strong></td>
								<td data-label="Penulis"><span class="cell-val">{buku.penulis}</span></td>
								<td data-label="ISBN"><code class="cell-val">{buku.isbn}</code></td>
								<td data-label="Stok">
									<span class="badge {buku.stok > 0 ? 'badge-sukses' : 'badge-peringatan'}">
										{buku.stok}
									</span>
								</td>
								<td data-label="Aksi">
									<div class="aksi-grup">
										<a href="/buku/{buku.id}" class="btn btn-secondary btn-sm">Detail</a>
										<button
											type="button"
											class="btn btn-secondary btn-sm"
											onclick={() => mulaiEdit(buku)}
										>
											Ubah
										</button>
										<button
											type="button"
											class="btn btn-danger btn-sm"
											disabled={sedangMenghapus === buku.id}
											onclick={() => handleHapusBuku(buku)}
										>
											{sedangMenghapus === buku.id ? 'Menghapus...' : 'Hapus'}
										</button>
									</div>
								</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		{/if}

		{#if totalHalaman > 1}
			<div class="pagination">
				<span class="muted">
					Halaman {halamanSaatIni} dari {totalHalaman} ({bukuTersaring.length} buku)
				</span>
				<div class="aksi-grup">
					<button
						type="button"
						class="btn btn-secondary btn-sm"
						disabled={halamanSaatIni === 1}
						onclick={() => (halamanSaatIni -= 1)}
					>
						Sebelumnya
					</button>
					{#each daftarNomorHalaman as nomor (nomor)}
						<button
							type="button"
							class="btn btn-sm {nomor === halamanSaatIni ? '' : 'btn-secondary'}"
							onclick={() => (halamanSaatIni = nomor)}
						>
							{nomor}
						</button>
					{/each}
					<button
						type="button"
						class="btn btn-secondary btn-sm"
						disabled={halamanSaatIni === totalHalaman}
						onclick={() => (halamanSaatIni += 1)}
					>
						Berikutnya
					</button>
				</div>
			</div>
		{/if}
	</div>
</section>

<style>
	.toolbar-katalog {
		display: flex;
		align-items: center;
		gap: 0.65rem;
		flex-wrap: wrap;
		flex: 1 1 260px;
		justify-content: flex-end;
	}

	.cari-box {
		min-width: 220px;
		flex: 1 1 260px;
		max-width: 360px;
	}

	.cari-box input {
		width: 100%;
		padding: 0.55rem 0.8rem;
		border: 1px solid var(--border-strong);
		border-radius: 8px;
		font-size: 0.92rem;
	}

	.katalog-grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(230px, 1fr));
		gap: 1rem;
	}

	.buku-kartu {
		background: var(--surface-tint);
		border: 1px solid #e0e7ff;
		border-radius: 14px;
		padding: 0.95rem;
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
	}

	.buku-kartu-isi {
		flex: 1;
	}

	.buku-kartu-isi h3 {
		font-size: 0.98rem;
		line-height: 1.3;
		margin: 0 0 0.25rem;
		color: var(--text);
	}

	.penulis-teks {
		margin: 0 0 0.3rem;
		font-size: 0.84rem;
		font-weight: 600;
		color: var(--primary-strong);
	}

	.isbn-teks {
		margin: 0;
		font-size: 0.78rem;
		color: var(--muted);
	}

	.buku-kartu-aksi {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem;
	}

	.aksi-utama {
		flex: 1 1 100%;
	}

	.pagination {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 0.75rem;
		flex-wrap: wrap;
		margin-top: 1.25rem;
		padding-top: 0.85rem;
		border-top: 1px solid var(--border);
	}
</style>
