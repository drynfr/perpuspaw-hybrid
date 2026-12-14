<script lang="ts">
	import { PUBLIC_APK_URL } from '$app/env/public';
	import { adalahAdmin, auth } from '#lib/auth.svelte.ts';
	import { adalahPlatformNative, dapatkanNamaPlatform } from '#lib/native.ts';
	import { onMount } from 'svelte';

	let modeNative = $state(false);
	let platformAktif = $state('web');

	onMount(() => {
		modeNative = adalahPlatformNative();
		platformAktif = dapatkanNamaPlatform();
	});
</script>

<section class="card">
	<div class="hero-top">
		<div>
			<h1>Sistem Perpustakaan Kampus (PerpusPAW)</h1>
			<p class="muted">
				Aplikasi hybrid perpustakaan berbasis Web (SvelteKit SPA) dan Mobile Android (Capacitor)
				yang terhubung ke REST API PostgreSQL.
			</p>
		</div>
		{#if modeNative}
			<span class="badge badge-sukses">Berjalan di Aplikasi Android Capacitor</span>
		{:else}
			<span class="badge badge-netral">Mode Browser Web ({platformAktif})</span>
		{/if}
	</div>

	{#if auth.token && auth.user}
		<p>
			Anda masuk sebagai <strong>{auth.user.nama}</strong>
			(<span class="badge badge-info">{auth.user.role}</span>).
		</p>
		<div class="aksi-grup">
			<a href="/buku" class="btn">{adalahAdmin() ? 'Kelola Katalog Buku' : 'Jelajahi Katalog Buku'}</a>
			<a href="/peminjaman" class="btn btn-secondary">
				{adalahAdmin() ? 'Kelola Semua Peminjaman' : 'Peminjaman Saya'}
			</a>
			{#if adalahAdmin()}
				<a href="/anggota" class="btn btn-secondary">Kelola Anggota</a>
			{/if}
		</div>
	{:else}
		<p>Silakan masuk atau daftar akun terlebih dahulu untuk mengakses layanan perpustakaan.</p>
		<div class="aksi-grup">
			<a href="/login" class="btn">Masuk</a>
			<a href="/register" class="btn btn-secondary">Daftar Akun</a>
		</div>
	{/if}
</section>

<section class="card kartu-mobile">
	<div class="card-header">
		<div>
			<h2>Aplikasi Mobile Android (Hybrid Capacitor)</h2>
			<p class="muted">
				Dilengkapi fitur native <strong>Geolokasi GPS</strong> saat peminjaman/pengembalian dan
				<strong>Kamera Belakang</strong> untuk foto bukti pengembalian buku di rak.
			</p>
		</div>
		{#if modeNative}
			<span class="badge badge-sukses">Fitur Native Aktif</span>
		{:else}
			<a href={PUBLIC_APK_URL} class="btn" download>Unduh APK Android</a>
		{/if}
	</div>

	{#if modeNative}
		<p class="catatan-kecil">
			Aplikasi ini berjalan di dalam runtime native Android Capacitor (<code>id.my.drynfr.perpuspaw</code>).
			Izin akses lokasi GPS dan kamera belakang akan diminta secara otomatis saat Anda meminjam atau
			mengembalikan buku.
		</p>
	{:else}
		<p class="catatan-kecil">
			Mengakses dari browser? Anda tetap dapat mencoba pengambilan koordinat lokasi dan unggah foto
			kamera terkompresi langsung dari web, atau unduh berkas APK untuk pengalaman native penuh di
			perangkat Android.
		</p>
	{/if}
</section>

<section class="stats-grid">
	<div class="card">
		<h3>Katalog Buku</h3>
		<p class="muted">
			Pencarian instan berdasarkan judul, penulis, atau ISBN beserta pemantauan stok real-time.
		</p>
	</div>
	<div class="card">
		<h3>Peminjaman + GPS &amp; Kamera</h3>
		<p class="muted">
			Pencatatan koordinat GPS peminjaman serta bukti foto buku di rak perpustakaan saat pengembalian.
		</p>
	</div>
	<div class="card">
		<h3>Keamanan RBAC &amp; Anti-IDOR</h3>
		<p class="muted">
			Otorisasi JWT terpisah antara Admin dan Anggota sehingga riwayat transaksi tiap anggota terlindungi.
		</p>
	</div>
</section>

<style>
	.hero-top {
		display: flex;
		justify-content: space-between;
		align-items: flex-start;
		gap: 0.75rem;
		flex-wrap: wrap;
	}

	.kartu-mobile {
		border-left: 4px solid var(--primary);
	}

	.catatan-kecil {
		margin: 0;
		font-size: 0.88rem;
		color: var(--muted);
	}
</style>
