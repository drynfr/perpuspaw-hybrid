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

	type KunciAwalan = 'SEMUA' | 'ANGKA' | 'SIMBOL' | string;
	type ModeUrutan = 'default' | 'judul-asc' | 'judul-desc' | 'stok-desc';
	type ItemHalaman = number | 'ellipsis-kiri' | 'ellipsis-kanan';

	const DAFTAR_HURUF = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
	const DAFTAR_INDEKS: { kunci: KunciAwalan; label: string }[] = [
		{ kunci: 'SEMUA', label: 'Semua' },
		...DAFTAR_HURUF.map((h) => ({ kunci: h, label: h })),
		{ kunci: 'ANGKA', label: '0–9' },
		{ kunci: 'SIMBOL', label: 'Simbol' }
	];
	const OPSI_PER_HALAMAN = [8, 12, 24] as const;

	let daftarBuku = $state<Buku[]>([]);
	let memuat = $state(true);
	let galatDaftar = $state('');

	let kataKunci = $state('');
	let filterAwalan = $state<KunciAwalan>('SEMUA');
	let urutan = $state<ModeUrutan>('default');
	let perHalaman = $state<number>(12);
	let modeTampilan = $state<'kartu' | 'tabel'>('kartu');
	let bukuEdit = $state<Buku | null>(null);
	let sedangMengirim = $state(false);
	let sedangMenghapus = $state<number | null>(null);

	let pesanSukses = $state('');
	let pesanGalat = $state('');

	let formWrapperEl = $state<HTMLDivElement | null>(null);
	let sorotKey = $state(0);
	let halamanSaatIni = $state(1);

	function kategoriAwalanJudul(judul: string): Exclude<KunciAwalan, 'SEMUA'> {
		const bersih = judul
			.trim()
			.normalize('NFD')
			.replace(/[\u0300-\u036f]/g, '');
		const awal = bersih.charAt(0);
		if (!awal) return 'SIMBOL';
		if (/^[0-9]$/.test(awal)) return 'ANGKA';
		if (/^[a-zA-Z]$/.test(awal)) return awal.toUpperCase();
		return 'SIMBOL';
	}

	// 1. Saring berdasarkan kata kunci pencarian (judul, penulis, ISBN)
	let bukuCocokPencarian = $derived.by(() => {
		const kunci = kataKunci.trim().toLowerCase();
		if (!kunci) return daftarBuku;
		return daftarBuku.filter(
			(b) =>
				b.judul.toLowerCase().includes(kunci) ||
				b.penulis.toLowerCase().includes(kunci) ||
				b.isbn.toLowerCase().includes(kunci)
		);
	});

	// 2. Hitung jumlah buku per indeks awalan (berdasarkan subset pencarian aktif)
	let hitungPerIndeks = $derived.by(() => {
		const peta: Record<string, number> = {
			SEMUA: bukuCocokPencarian.length,
			ANGKA: 0,
			SIMBOL: 0
		};
		for (const h of DAFTAR_HURUF) {
			peta[h] = 0;
		}
		for (const buku of bukuCocokPencarian) {
			const kat = kategoriAwalanJudul(buku.judul);
			peta[kat] = (peta[kat] ?? 0) + 1;
		}
		return peta;
	});

	// 3. Terapkan filter awalan (Semua, A–Z, 0–9, Simbol) + pengurutan opsional
	let bukuTersaring = $derived.by(() => {
		const setelahAwalan =
			filterAwalan === 'SEMUA'
				? bukuCocokPencarian
				: bukuCocokPencarian.filter((b) => kategoriAwalanJudul(b.judul) === filterAwalan);

		if (urutan === 'default') return setelahAwalan;

		const salinan = [...setelahAwalan];
		if (urutan === 'judul-asc') {
			salinan.sort((a, b) => a.judul.localeCompare(b.judul, 'id', { sensitivity: 'base' }));
		} else if (urutan === 'judul-desc') {
			salinan.sort((a, b) => b.judul.localeCompare(a.judul, 'id', { sensitivity: 'base' }));
		} else if (urutan === 'stok-desc') {
			salinan.sort(
				(a, b) => b.stok - a.stok || a.judul.localeCompare(b.judul, 'id', { sensitivity: 'base' })
			);
		}
		return salinan;
	});

	let totalJudul = $derived(daftarBuku.length);
	let totalStok = $derived(daftarBuku.reduce((jumlah, b) => jumlah + b.stok, 0));
	let jumlahTampil = $derived(bukuTersaring.length);

	// 4. Pagination + elipsis ringkas saat halaman banyak
	let totalHalaman = $derived(Math.max(1, Math.ceil(bukuTersaring.length / perHalaman)));
	let indeksMulai = $derived((halamanSaatIni - 1) * perHalaman);
	let bukuHalamanIni = $derived.by(() =>
		bukuTersaring.slice(indeksMulai, indeksMulai + perHalaman)
	);
	let rentangAwal = $derived(bukuTersaring.length === 0 ? 0 : indeksMulai + 1);
	let rentangAkhir = $derived(Math.min(indeksMulai + perHalaman, bukuTersaring.length));

	let daftarItemHalaman = $derived.by((): ItemHalaman[] => {
		if (totalHalaman <= 7) {
			return Array.from({ length: totalHalaman }, (_, idx) => idx + 1);
		}
		const hasil: ItemHalaman[] = [1];
		const awal = Math.max(2, halamanSaatIni - 1);
		const akhir = Math.min(totalHalaman - 1, halamanSaatIni + 1);
		if (awal > 2) hasil.push('ellipsis-kiri');
		for (let n = awal; n <= akhir; n++) {
			hasil.push(n);
		}
		if (akhir < totalHalaman - 1) hasil.push('ellipsis-kanan');
		hasil.push(totalHalaman);
		return hasil;
	});

	let adaFilterAktif = $derived(kataKunci.trim() !== '' || filterAwalan !== 'SEMUA');

	// Reset otomatis ke halaman 1 setiap kali pencarian, filter awalan, perHalaman, atau urutan berubah
	$effect(() => {
		kataKunci;
		filterAwalan;
		perHalaman;
		urutan;
		halamanSaatIni = 1;
	});

	$effect(() => {
		if (halamanSaatIni > totalHalaman) {
			halamanSaatIni = totalHalaman;
		}
	});

	function resetSemuaFilter() {
		kataKunci = '';
		filterAwalan = 'SEMUA';
		urutan = 'default';
	}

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
			<div class="stat-label">Hasil Tersaring</div>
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
						aria-label="Cari buku berdasarkan judul, penulis, atau ISBN"
					/>
				</div>

				<div class="urut-box">
					<label for="urut-buku" class="label-inline">Urutkan</label>
					<select id="urut-buku" bind:value={urutan}>
						<option value="default">Default</option>
						<option value="judul-asc">Judul A–Z</option>
						<option value="judul-desc">Judul Z–A</option>
						<option value="stok-desc">Stok Terbanyak</option>
					</select>
				</div>

				{#if adalahAdmin()}
					<div class="aksi-grup" role="group" aria-label="Pilih mode tampilan">
						<button
							type="button"
							class="btn btn-sm {modeTampilan === 'kartu' ? '' : 'btn-secondary'}"
							aria-pressed={modeTampilan === 'kartu'}
							onclick={() => (modeTampilan = 'kartu')}
						>
							Kartu
						</button>
						<button
							type="button"
							class="btn btn-sm {modeTampilan === 'tabel' ? '' : 'btn-secondary'}"
							aria-pressed={modeTampilan === 'tabel'}
							onclick={() => (modeTampilan = 'tabel')}
						>
							Tabel
						</button>
					</div>
				{/if}
			</div>
		</div>

		{#if !memuat && !galatDaftar && daftarBuku.length > 0}
			<div class="indeks-wrap">
				<div class="indeks-bar" role="group" aria-label="Filter awalan judul buku">
					{#each DAFTAR_INDEKS as item (item.kunci)}
						{@const jumlah = hitungPerIndeks[item.kunci] ?? 0}
						{@const aktif = filterAwalan === item.kunci}
						{@const nonaktif = item.kunci !== 'SEMUA' && jumlah === 0 && !aktif}
						<button
							type="button"
							class="indeks-pill"
							class:aktif
							disabled={nonaktif}
							aria-pressed={aktif}
							title="{item.label} ({jumlah} buku)"
							onclick={() => (filterAwalan = item.kunci)}
						>
							<span>{item.label}</span>
							{#if item.kunci === 'SEMUA' || jumlah > 0}
								<span class="indeks-count" aria-hidden="true">{jumlah}</span>
							{/if}
						</button>
					{/each}
				</div>

				{#if adaFilterAktif}
					<div class="filter-status" aria-live="polite">
						<span class="muted">
							Menampilkan <strong>{jumlahTampil}</strong> buku
							{#if filterAwalan !== 'SEMUA'}
								dengan awalan
								<strong>
									{filterAwalan === 'ANGKA'
										? '0–9'
										: filterAwalan === 'SIMBOL'
											? 'Simbol'
											: filterAwalan}
								</strong>
							{/if}
							{#if kataKunci.trim()}
								untuk pencarian "<strong>{kataKunci.trim()}</strong>"
							{/if}
						</span>
						<button type="button" class="btn btn-secondary btn-sm" onclick={resetSemuaFilter}>
							Reset Filter
						</button>
					</div>
				{/if}
			</div>
		{/if}

		{#if memuat}
			<p class="muted">Sedang memuat daftar buku...</p>
		{:else if galatDaftar}
			<AlertBanner jenis="galat" pesan={galatDaftar} />
		{:else if bukuTersaring.length === 0}
			<div class="kosong-box">
				<p class="muted">
					{adaFilterAktif
						? 'Tidak ada buku yang cocok dengan pencarian atau indeks awalan yang dipilih.'
						: 'Belum ada data buku.'}
				</p>
				{#if adaFilterAktif}
					<button type="button" class="btn btn-secondary btn-sm" onclick={resetSemuaFilter}>
						Tampilkan Semua Buku
					</button>
				{/if}
			</div>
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
			<div
				class="table-wrap table-responsive"
				tabindex="0"
				role="region"
				aria-label="Tabel daftar buku"
			>
				<table>
					<thead>
						<tr>
							<th scope="col">ID</th>
							<th scope="col">Judul</th>
							<th scope="col">Penulis</th>
							<th scope="col">ISBN</th>
							<th scope="col">Stok</th>
							<th scope="col">Aksi</th>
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

		{#if !memuat && !galatDaftar && bukuTersaring.length > 0}
			<div class="pagination">
				<div class="pagination-meta">
					<span class="muted">
						Menampilkan <strong>{rentangAwal}–{rentangAkhir}</strong> dari
						<strong>{bukuTersaring.length}</strong> buku
						{#if totalHalaman > 1}
							(Halaman {halamanSaatIni}/{totalHalaman})
						{/if}
					</span>
					<div class="per-halaman-box">
						<label for="per-halaman-buku" class="label-inline">Per halaman</label>
						<select id="per-halaman-buku" bind:value={perHalaman}>
							{#each OPSI_PER_HALAMAN as opsi (opsi)}
								<option value={opsi}>{opsi}</option>
							{/each}
						</select>
					</div>
				</div>

				{#if totalHalaman > 1}
					<nav class="aksi-grup" aria-label="Navigasi halaman katalog buku">
						<button
							type="button"
							class="btn btn-secondary btn-sm"
							disabled={halamanSaatIni === 1}
							onclick={() => (halamanSaatIni -= 1)}
						>
							Sebelumnya
						</button>
						{#each daftarItemHalaman as item (item)}
							{#if typeof item === 'number'}
								<button
									type="button"
									class="btn btn-sm {item === halamanSaatIni ? '' : 'btn-secondary'}"
									aria-current={item === halamanSaatIni ? 'page' : undefined}
									onclick={() => (halamanSaatIni = item)}
								>
									{item}
								</button>
							{:else}
								<span class="ellipsis-halaman" aria-hidden="true">…</span>
							{/if}
						{/each}
						<button
							type="button"
							class="btn btn-secondary btn-sm"
							disabled={halamanSaatIni === totalHalaman}
							onclick={() => (halamanSaatIni += 1)}
						>
							Berikutnya
						</button>
					</nav>
				{/if}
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
		flex: 1 1 300px;
		justify-content: flex-end;
	}

	.cari-box {
		min-width: 200px;
		flex: 1 1 230px;
		max-width: 340px;
	}

	.cari-box input {
		width: 100%;
		padding: 0.55rem 0.8rem;
		border: 1px solid var(--border-strong);
		border-radius: 8px;
		font-size: 0.92rem;
	}

	.urut-box,
	.per-halaman-box {
		display: inline-flex;
		align-items: center;
		gap: 0.45rem;
	}

	.label-inline {
		font-size: 0.83rem;
		font-weight: 600;
		color: var(--muted);
		white-space: nowrap;
	}

	.urut-box select,
	.per-halaman-box select {
		padding: 0.44rem 0.65rem;
		border: 1px solid var(--border-strong);
		border-radius: 8px;
		font-size: 0.86rem;
		background: var(--surface);
		color: var(--text);
	}

	.indeks-wrap {
		margin-bottom: 1rem;
		padding-bottom: 0.85rem;
		border-bottom: 1px solid var(--border);
	}

	.indeks-bar {
		display: flex;
		align-items: center;
		gap: 0.35rem;
		overflow-x: auto;
		overscroll-behavior-x: contain;
		padding: 0.15rem 0.1rem 0.45rem;
		scrollbar-width: thin;
	}

	.indeks-pill {
		flex: 0 0 auto;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 0.28rem;
		min-inline-size: max(2.1rem, var(--target-size));
		min-block-size: max(2rem, var(--target-size));
		padding: 0.28rem 0.6rem;
		border: 1px solid var(--border);
		border-radius: 999px;
		background: var(--surface);
		color: var(--text);
		font-size: 0.82rem;
		font-weight: 600;
		cursor: pointer;
		transition:
			background-color 0.15s ease,
			border-color 0.15s ease,
			color 0.15s ease;
	}

	.indeks-pill:hover:not(:disabled):not(.aktif) {
		background: var(--surface-tint);
		border-color: var(--primary);
		color: var(--primary-strong);
	}

	.indeks-pill.aktif {
		background: var(--primary);
		border-color: var(--primary);
		color: #ffffff;
	}

	.indeks-pill:disabled {
		opacity: 0.38;
		background: var(--bg-subtle);
		color: var(--muted);
		cursor: not-allowed;
	}

	.indeks-count {
		font-size: 0.72rem;
		font-weight: 700;
		padding: 0.05rem 0.35rem;
		border-radius: 999px;
		background: var(--surface-tint);
		color: var(--primary-strong);
	}

	.indeks-pill.aktif .indeks-count {
		background: rgba(255, 255, 255, 0.22);
		color: #ffffff;
	}

	.filter-status {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.65rem;
		flex-wrap: wrap;
		margin-top: 0.45rem;
	}

	.kosong-box {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 0.6rem;
		padding: 0.5rem 0;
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
		gap: 0.85rem;
		flex-wrap: wrap;
		margin-top: 1.25rem;
		padding-top: 0.85rem;
		border-top: 1px solid var(--border);
	}

	.pagination-meta {
		display: flex;
		align-items: center;
		gap: 0.85rem;
		flex-wrap: wrap;
	}

	.ellipsis-halaman {
		padding: 0 0.35rem;
		color: var(--muted);
		font-weight: 600;
	}
</style>
