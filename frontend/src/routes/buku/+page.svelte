<script lang="ts">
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
	import BukuForm from '#lib/components/BukuForm.svelte';
	import { onMount } from 'svelte';

	let daftarBuku = $state<Buku[]>([]);
	let memuat = $state(true);
	let galatDaftar = $state('');

	let kataKunci = $state('');
	let bukuEdit = $state<Buku | null>(null);
	let sedangMengirim = $state(false);
	let sedangMenghapus = $state<number | null>(null);

	let pesanSukses = $state('');
	let pesanGalat = $state('');

	let formWrapperEl = $state<HTMLDivElement | null>(null);
	let sorotKey = $state(0);
	let menuTerbukaId = $state<number | null>(null);

	const PER_HALAMAN = 10;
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

	// Pagination 10 buku per halaman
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

	// Pastikan halaman saat ini tidak melebihi total halaman (mis. setelah hapus data)
	$effect(() => {
		if (halamanSaatIni > totalHalaman) {
			halamanSaatIni = totalHalaman;
		}
	});

	function mulaiEdit(buku: Buku) {
		bukuEdit = buku;
		menuTerbukaId = null;
		sorotKey += 1;
		formWrapperEl?.scrollIntoView({ behavior: 'smooth', block: 'start' });
	}

	function toggleMenuAksi(event: MouseEvent, id: number) {
		event.stopPropagation();
		menuTerbukaId = menuTerbukaId === id ? null : id;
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
		muatBuku();
	});

	async function handleSimpanBuku(data: { judul: string; penulis: string; isbn: string; stok: number }) {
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

<svelte:window onclick={() => (menuTerbukaId = null)} />

<section>
	<div class="card-header">
		<div>
			<h1>Katalog Buku</h1>
			<p class="muted">
				{adalahAdmin()
					? 'Kelola koleksi buku perpustakaan.'
					: 'Jelajahi koleksi dan ketersediaan stok buku perpustakaan.'}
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
			<div class="cari-box">
				<input
					type="search"
					placeholder="Cari judul, penulis, atau ISBN..."
					bind:value={kataKunci}
					aria-label="Cari buku"
				/>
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
		{:else}
			<div class="table-wrap" class:ruang-dropdown={menuTerbukaId !== null}>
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
								<td>{buku.id}</td>
								<td><strong>{buku.judul}</strong></td>
								<td>{buku.penulis}</td>
								<td><code>{buku.isbn}</code></td>
								<td>
									<span class="badge {buku.stok > 0 ? 'badge-sukses' : 'badge-peringatan'}">
										{buku.stok}
									</span>
								</td>
								<td>
									{#if adalahAdmin()}
										<div class="dropdown-wrap">
											<button
												type="button"
												class="btn btn-secondary btn-sm"
												aria-expanded={menuTerbukaId === buku.id}
												onclick={(e) => toggleMenuAksi(e, buku.id)}
											>
												Aksi ▾
											</button>
											{#if menuTerbukaId === buku.id}
												<div class="dropdown-menu" role="menu">
													<a href="/buku/{buku.id}" class="dropdown-item" role="menuitem">
														Detail
													</a>
													<button
														type="button"
														class="dropdown-item"
														role="menuitem"
														onclick={() => mulaiEdit(buku)}
													>
														Ubah
													</button>
													<button
														type="button"
														class="dropdown-item dropdown-danger"
														role="menuitem"
														disabled={sedangMenghapus === buku.id}
														onclick={() => {
															menuTerbukaId = null;
															handleHapusBuku(buku);
														}}
													>
														{sedangMenghapus === buku.id ? 'Menghapus...' : 'Hapus'}
													</button>
												</div>
											{/if}
										</div>
									{:else}
										<a href="/buku/{buku.id}" class="btn btn-secondary btn-sm">Detail</a>
									{/if}
								</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>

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
		{/if}
	</div>
</section>

<style>
	.cari-box {
		min-width: 240px;
		flex: 0 1 320px;
	}

	.cari-box input {
		width: 100%;
		padding: 0.5rem 0.75rem;
		border: 1px solid var(--border);
		border-radius: 6px;
		font-size: 0.92rem;
	}

	.ruang-dropdown {
		padding-bottom: 6.5rem;
	}

	.dropdown-wrap {
		position: relative;
		display: inline-block;
	}

	.dropdown-menu {
		position: absolute;
		right: 0;
		top: calc(100% + 4px);
		min-width: 130px;
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: 6px;
		box-shadow: 0 6px 16px rgba(15, 23, 42, 0.12);
		z-index: 20;
		display: flex;
		flex-direction: column;
		padding: 0.25rem;
	}

	.dropdown-item {
		display: block;
		width: 100%;
		text-align: left;
		background: none;
		border: none;
		padding: 0.45rem 0.65rem;
		border-radius: 4px;
		font-size: 0.85rem;
		font-weight: 500;
		color: var(--text);
		cursor: pointer;
		text-decoration: none;
	}

	.dropdown-item:hover:not(:disabled) {
		background-color: #f1f5f9;
		text-decoration: none;
	}

	.dropdown-item:disabled {
		opacity: 0.6;
		cursor: not-allowed;
	}

	.dropdown-danger {
		color: var(--danger);
	}

	.dropdown-danger:hover:not(:disabled) {
		background-color: #fee2e2;
	}

	.pagination {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 0.75rem;
		flex-wrap: wrap;
		margin-top: 1rem;
		padding-top: 0.75rem;
		border-top: 1px solid var(--border);
	}
</style>
