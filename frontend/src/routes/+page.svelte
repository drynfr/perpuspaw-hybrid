<script lang="ts">
	import { goto } from '$app/navigation';
	import { PUBLIC_APK_URL } from '$app/env/public';
	import { getDaftarBukuApi, type Buku } from '#lib/api.ts';
	import { adalahAdmin, auth } from '#lib/auth.svelte.ts';
	import BookCover from '#lib/components/BookCover.svelte';
	import { adalahPlatformNative, dapatkanNamaPlatform } from '#lib/native.ts';
	import { onMount } from 'svelte';

	let modeNative = $state(false);
	let platformAktif = $state('web');
	let kataCariHero = $state('');

	let bukuUnggulan = $state<Buku[]>([]);
	let memuatBuku = $state(true);

	let totalJudul = $derived(bukuUnggulan.length);
	let totalStok = $derived(bukuUnggulan.reduce((sum, b) => sum + b.stok, 0));
	let dekHero = $derived(bukuUnggulan.slice(0, 4));
	let katalogBeranda = $derived(bukuUnggulan.slice(0, 8));

	onMount(async () => {
		modeNative = adalahPlatformNative();
		platformAktif = dapatkanNamaPlatform();
		try {
			bukuUnggulan = await getDaftarBukuApi();
		} catch {
			bukuUnggulan = [];
		} finally {
			memuatBuku = false;
		}
	});

	function handleCariHero(event: SubmitEvent) {
		event.preventDefault();
		const q = kataCariHero.trim();
		const target = q ? `/buku?q=${encodeURIComponent(q)}` : '/buku';
		goto(auth.token ? target : '/login');
	}
</script>

<!-- Hero Section mengadaptasi struktur & palet Figma Books Store (#e4e4e7 + #1e1b4b + #6366f1) -->
<section class="hero-band">
	<div class="hero-grid">
		<div class="hero-copy">
			<div class="hero-status">
				{#if modeNative}
					<span class="badge badge-sukses">Berjalan di Aplikasi Android Capacitor</span>
				{:else}
					<span class="badge badge-info">Perpustakaan Hybrid • Mode {platformAktif}</span>
				{/if}
			</div>

			<h1 class="hero-title">
				Temukan dan pinjam buku kampus <span class="hero-accent">lebih cepat</span>
			</h1>

			<p class="hero-desc">
				Jelajahi katalog buku perpustakaan secara real-time, catat peminjaman berbasis koordinat
				GPS, dan verifikasi pengembalian buku dengan foto kamera belakang.
			</p>

			<form class="hero-search" onsubmit={handleCariHero} role="search">
				<span class="search-icon" aria-hidden="true">
					<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2">
						<circle cx="11" cy="11" r="7" />
						<path d="m20 20-3.5-3.5" />
					</svg>
				</span>
				<input
					type="search"
					bind:value={kataCariHero}
					placeholder="Cari judul buku, penulis, atau ISBN..."
					aria-label="Cari buku di perpustakaan"
				/>
				<button type="submit" class="btn btn-sm">Cari</button>
			</form>

			<div class="aksi-grup hero-actions">
				{#if auth.token && auth.user}
					<a href="/buku" class="btn">
						{adalahAdmin() ? 'Kelola Katalog Buku' : 'Jelajahi Katalog'}
					</a>
					<a href="/peminjaman" class="btn btn-dark">
						{adalahAdmin() ? 'Kelola Peminjaman' : 'Peminjaman Saya'}
					</a>
					{#if adalahAdmin()}
						<a href="/anggota" class="btn btn-secondary">Kelola Anggota</a>
					{/if}
				{:else}
					<a href="/login" class="btn">Masuk Akun</a>
					<a href="/register" class="btn btn-dark">Daftar Anggota</a>
				{/if}
			</div>

			{#if auth.token && auth.user}
				<p class="hero-user-note">
					Masuk sebagai <strong>{auth.user.nama}</strong> ({auth.user.role}).
				</p>
			{/if}
		</div>

		<!-- Dek 4 kartu buku miring 3D mengadaptasi Figma Hero Nodes 1:61-1:71 -->
		<div class="hero-deck" aria-hidden="true">
			{#if dekHero.length > 0}
				{#each [...dekHero].reverse() as buku, idx (buku.id)}
					<div class="deck-card deck-layer-{idx}">
						<BookCover
							id={buku.id}
							judul={buku.judul}
							penulis={buku.penulis}
							stok={buku.stok}
							tampilkanStok={false}
							ukuran="sm"
						/>
					</div>
				{/each}
			{:else}
				<div class="deck-card deck-layer-0"><BookCover id={3} judul="PostgreSQL Relasional" penulis="Dewi Kartika" tampilkanStok={false} ukuran="sm" /></div>
				<div class="deck-card deck-layer-1"><BookCover id={2} judul="Arsitektur Web" penulis="Bambang S." tampilkanStok={false} ukuran="sm" /></div>
				<div class="deck-card deck-layer-2"><BookCover id={1} judul="SvelteKit Modern" penulis="Rina Wulandari" tampilkanStok={false} ukuran="sm" /></div>
				<div class="deck-card deck-layer-3"><BookCover id={0} judul="REST API Node.js" penulis="Andi Prasetyo" tampilkanStok={false} ukuran="sm" /></div>
			{/if}
		</div>
	</div>
</section>

<!-- Koleksi Buku Unggulan (Kartu #eef2ff + tombol gelap #18181b dari Figma Books Store) -->
<section class="section-block">
	<div class="section-head">
		<div>
			<h2>Koleksi Buku Tersedia</h2>
			<p class="muted">
				{memuatBuku
					? 'Memuat katalog dari server...'
					: `${totalJudul} judul terdaftar dengan total ${totalStok} eksemplar tersedia.`}
			</p>
		</div>
		<a href={auth.token ? '/buku' : '/login'} class="btn btn-secondary btn-sm">Lihat Semua</a>
	</div>

	{#if memuatBuku}
		<p class="muted">Sedang memuat koleksi buku...</p>
	{:else if katalogBeranda.length === 0}
		<div class="card">
			<p class="muted" style="margin: 0;">Belum ada koleksi buku yang tersedia saat ini.</p>
		</div>
	{:else}
		<div class="books-carousel">
			{#each katalogBeranda as buku (buku.id)}
				<article class="book-card">
					<BookCover id={buku.id} judul={buku.judul} penulis={buku.penulis} stok={buku.stok} />
					<div class="book-card-body">
						<h3 class="book-title">{buku.judul}</h3>
						<p class="book-author">{buku.penulis}</p>
						<p class="book-isbn">ISBN: <code>{buku.isbn}</code></p>
					</div>
					<div class="book-card-actions">
						{#if auth.token}
							<a
								href={buku.stok > 0 ? `/peminjaman?bukuId=${buku.id}` : `/buku/${buku.id}`}
								class="btn btn-dark btn-full"
							>
								{buku.stok > 0 ? 'Pinjam Buku' : 'Lihat Detail'}
							</a>
						{:else}
							<a href="/login" class="btn btn-dark btn-full">Masuk untuk Pinjam</a>
						{/if}
					</div>
				</article>
			{/each}
		</div>
	{/if}
</section>

<!-- Highlight Banner (#fef9c3 mengadaptasi Award Section Figma Node 1:21) -->
<section class="mobile-banner">
	<div class="mobile-banner-copy">
		<h2>PerpusPAW Hybrid Android — GPS &amp; Kamera Bukti Rak</h2>
		<p>
			{#if modeNative}
				Aplikasi aktif di dalam runtime native Android Capacitor (<code>id.my.drynfr.perpuspaw</code>).
				Fitur native Geolokasi GPS dan Kamera Belakang siap digunakan langsung pada menu Peminjaman.
			{:else}
				Pasang aplikasi Android PerpusPAW untuk akses penuh GPS perangkat dan kamera belakang saat
				mengembalikan buku di rak perpustakaan, atau gunakan langsung dari browser web.
			{/if}
		</p>
		<div class="aksi-grup">
			{#if modeNative}
				<span class="badge badge-sukses">Fitur Native Aktif</span>
				<a href={auth.token ? '/peminjaman' : '/login'} class="btn">Buka Peminjaman</a>
			{:else}
				<a href={PUBLIC_APK_URL} class="btn" download>Unduh APK Android</a>
				<a href={auth.token ? '/peminjaman' : '/login'} class="btn btn-secondary">
					Coba di Browser
				</a>
			{/if}
		</div>
	</div>

	<div class="mobile-banner-art" aria-hidden="true">
		<div class="phone-frame">
			<div class="phone-notch"></div>
			<div class="phone-screen">
				<span class="badge badge-info">Capacitor 8</span>
				<strong>PerpusPAW</strong>
				<span>GPS • Kamera Rak</span>
			</div>
		</div>
	</div>
</section>

<!-- Ringkasan Fitur & Metrik -->
<section class="stats-grid">
	<div class="card feature-tile">
		<div class="feature-num">{totalJudul}</div>
		<h3>Katalog Terbuka</h3>
		<p class="muted">Pencarian cepat berdasarkan judul, penulis, maupun nomor ISBN.</p>
	</div>
	<div class="card feature-tile">
		<div class="feature-num">{totalStok}</div>
		<h3>Stok Sinkron Otomatis</h3>
		<p class="muted">Stok berkurang saat dipinjam dan bertambah otomatis saat dikembalikan.</p>
	</div>
	<div class="card feature-tile">
		<div class="feature-num">RBAC</div>
		<h3>Keamanan Anti-IDOR</h3>
		<p class="muted">Otorisasi JWT terpisah antara Admin dan Anggota pada setiap endpoint API.</p>
	</div>
</section>

<style>
	.hero-band {
		background: linear-gradient(135deg, #e4e4e7 0%, #ede9fe 100%);
		border-radius: 16px;
		padding: clamp(1.5rem, 4vw, 3rem);
		margin-bottom: 2rem;
		overflow: hidden;
	}

	.hero-grid {
		display: grid;
		grid-template-columns: minmax(0, 1.35fr) minmax(220px, 0.9fr);
		gap: 2rem;
		align-items: center;
	}

	.hero-status {
		margin-bottom: 0.75rem;
	}

	.hero-title {
		font-size: clamp(1.85rem, 4.4vw, 3.1rem);
		line-height: 1.12;
		margin-bottom: 0.85rem;
		color: var(--ink-hero);
	}

	.hero-accent {
		color: var(--primary);
	}

	.hero-desc {
		font-size: 1rem;
		color: #312e81;
		max-width: 52ch;
		margin-top: 0;
		margin-bottom: 1.25rem;
	}

	.hero-search {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		background: rgba(255, 255, 255, 0.92);
		border: 1px solid rgba(30, 27, 75, 0.16);
		border-radius: 10px;
		padding: 0.35rem 0.4rem 0.35rem 0.75rem;
		max-width: 460px;
		margin-bottom: 1.1rem;
		box-shadow: 0 4px 14px rgba(30, 27, 75, 0.06);
	}

	.search-icon {
		color: var(--muted);
		display: inline-flex;
		flex-shrink: 0;
	}

	.hero-search input {
		flex: 1;
		min-width: 0;
		border: none;
		background: transparent;
		font-size: 0.94rem;
		color: var(--text);
		padding: 0.35rem 0.25rem;
	}

	.hero-search input:focus {
		outline: none;
	}

	.hero-actions {
		margin-bottom: 0.4rem;
	}

	.hero-user-note {
		margin: 0.5rem 0 0;
		font-size: 0.86rem;
		color: #312e81;
	}

	/* Dek 4 kartu miring 3D */
	.hero-deck {
		position: relative;
		height: 290px;
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.deck-card {
		position: absolute;
		width: 176px;
		border-radius: 14px;
		box-shadow: 0 18px 34px -12px rgba(15, 23, 42, 0.32);
		transition: transform 0.25s ease;
	}

	.deck-layer-0 {
		transform: translate(38px, 10px) rotate(9deg) scale(0.9);
		opacity: 0.85;
	}

	.deck-layer-1 {
		transform: translate(22px, 6px) rotate(6deg) scale(0.94);
		opacity: 0.92;
	}

	.deck-layer-2 {
		transform: translate(8px, 2px) rotate(3deg) scale(0.97);
	}

	.deck-layer-3 {
		transform: translate(-10px, 0) rotate(-1deg);
	}

	.section-block {
		margin-bottom: 2rem;
	}

	.section-head {
		display: flex;
		justify-content: space-between;
		align-items: flex-end;
		gap: 0.75rem;
		margin-bottom: 1rem;
		flex-wrap: wrap;
	}

	.section-head h2 {
		margin-bottom: 0.2rem;
	}

	.section-head p {
		margin: 0;
	}

	/* Horizontal snap-carousel di HP, grid rapi di desktop */
	.books-carousel {
		display: grid;
		grid-auto-flow: column;
		grid-auto-columns: minmax(225px, 245px);
		gap: 1rem;
		overflow-x: auto;
		scroll-snap-type: x proximity;
		padding-bottom: 0.5rem;
	}

	.book-card {
		scroll-snap-align: start;
		background: var(--surface-tint);
		border: 1px solid #e0e7ff;
		border-radius: 14px;
		padding: 0.95rem;
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
	}

	.book-card-body {
		flex: 1;
	}

	.book-title {
		font-size: 0.98rem;
		line-height: 1.3;
		margin: 0 0 0.25rem;
		color: var(--text);
	}

	.book-author {
		margin: 0 0 0.35rem;
		font-size: 0.84rem;
		font-weight: 600;
		color: var(--primary-strong);
	}

	.book-isbn {
		margin: 0;
		font-size: 0.78rem;
		color: var(--muted);
	}

	.btn-full {
		width: 100%;
	}

	/* Highlight Banner #fef9c3 */
	.mobile-banner {
		background: var(--highlight-bg);
		border: 1px solid var(--highlight-border);
		border-radius: 16px;
		padding: clamp(1.25rem, 3.5vw, 2.25rem);
		margin-bottom: 2rem;
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 1.5rem;
		flex-wrap: wrap;
	}

	.mobile-banner-copy {
		flex: 1 1 320px;
	}

	.mobile-banner-copy h2 {
		color: var(--text);
		margin-bottom: 0.5rem;
	}

	.mobile-banner-copy p {
		color: #3f3f46;
		margin-top: 0;
		margin-bottom: 1rem;
		max-width: 58ch;
	}

	.mobile-banner-art {
		flex: 0 0 auto;
	}

	.phone-frame {
		width: 156px;
		padding: 0.5rem;
		border-radius: 22px;
		background: #18181b;
		box-shadow: 0 14px 28px -10px rgba(24, 24, 27, 0.35);
	}

	.phone-notch {
		width: 48px;
		height: 6px;
		border-radius: 999px;
		background: #3f3f46;
		margin: 0.15rem auto 0.45rem;
	}

	.phone-screen {
		background: #ffffff;
		border-radius: 15px;
		padding: 1rem 0.75rem;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.35rem;
		text-align: center;
		font-size: 0.78rem;
		color: var(--muted);
	}

	.phone-screen strong {
		color: var(--ink-hero);
		font-size: 0.98rem;
	}

	.feature-tile {
		margin-bottom: 0;
	}

	.feature-num {
		font-size: 1.65rem;
		font-weight: 800;
		color: var(--primary-strong);
		margin-bottom: 0.25rem;
	}

	.feature-tile h3 {
		font-size: 1rem;
		margin-bottom: 0.3rem;
	}

	.feature-tile p {
		margin: 0;
	}

	@media (max-width: 820px) {
		.hero-grid {
			grid-template-columns: 1fr;
		}

		.hero-deck {
			height: 215px;
		}

		.deck-card {
			width: 138px;
		}

		.mobile-banner-art {
			display: none;
		}
	}
</style>
