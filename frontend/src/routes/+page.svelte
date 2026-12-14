<script lang="ts">
	import { auth } from '#lib/auth.svelte.ts';
</script>

<section class="card">
	<h1>Selamat Datang di Sistem Perpustakaan</h1>
	<p class="muted">
		Aplikasi frontend SvelteKit SPA yang terintegrasi dengan REST API Perpustakaan (Tugas 3).
	</p>

	{#if auth.token && auth.user}
		<p>
			Anda masuk sebagai <strong>{auth.user.nama}</strong>
			(<span class="badge badge-info">{auth.user.role}</span>).
		</p>
		<div class="aksi-grup">
			<a href="/buku" class="btn">Kelola Katalog Buku</a>
			<a href="/peminjaman" class="btn btn-secondary">Kelola Peminjaman</a>
			{#if auth.user.role === 'admin'}
				<a href="/anggota" class="btn btn-secondary">Kelola Anggota</a>
			{/if}
		</div>
	{:else}
		<p>Silakan masuk atau daftar akun terlebih dahulu untuk mengakses fitur perpustakaan.</p>
		<div class="aksi-grup">
			<a href="/login" class="btn">Masuk</a>
			<a href="/register" class="btn btn-secondary">Daftar Akun</a>
		</div>
	{/if}
</section>

<section class="stats-grid">
	<div class="card">
		<h3>Katalog Buku</h3>
		<p class="muted">Cari buku secara instan, tambah, ubah, dan lihat detail stok buku.</p>
	</div>
	<div class="card">
		<h3>Peminjaman</h3>
		<p class="muted">Catat peminjaman dan pengembalian buku dengan pembaruan stok otomatis.</p>
	</div>
	<div class="card">
		<h3>Manajemen Anggota</h3>
		<p class="muted">Kelola data anggota perpustakaan dan hak akses khusus admin.</p>
	</div>
</section>
