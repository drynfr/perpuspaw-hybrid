<script lang="ts">
	import { page } from '$app/state';
	import { auth, logout } from '#lib/auth.svelte.ts';

	interface Props {
		judulAplikasi?: string;
	}

	let { judulAplikasi = 'PerpusKu' }: Props = $props();

	let pathAktif = $derived(page.url.pathname);
</script>

<header class="navbar">
	<div class="navbar-inner">
		<a href="/" class="brand">{judulAplikasi}</a>

		<nav class="nav-links" aria-label="Navigasi utama">
			<a href="/" class:aktif={pathAktif === '/'}>Beranda</a>

			{#if auth.token}
				<a href="/buku" class:aktif={pathAktif.startsWith('/buku')}>Buku</a>
				<a href="/peminjaman" class:aktif={pathAktif.startsWith('/peminjaman')}>Peminjaman</a>
				{#if auth.user?.role === 'admin'}
					<a href="/anggota" class:aktif={pathAktif.startsWith('/anggota')}>Anggota</a>
				{/if}
			{:else}
				<a href="/login" class:aktif={pathAktif === '/login'}>Masuk</a>
				<a href="/register" class:aktif={pathAktif === '/register'}>Daftar</a>
			{/if}
		</nav>

		{#if auth.token && auth.user}
			<div class="nav-user">
				<span class="user-info">
					{auth.user.nama}
					<span class="role-badge">{auth.user.role}</span>
				</span>
				<button type="button" class="btn-keluar" onclick={logout}>Keluar</button>
			</div>
		{/if}
	</div>
</header>

<style>
	.navbar {
		background-color: #0f172a;
		color: #f8fafc;
		border-bottom: 1px solid #1e293b;
		padding-top: env(safe-area-inset-top, 0px);
	}

	.navbar-inner {
		max-width: 1024px;
		margin: 0 auto;
		padding: 0.75rem 1rem;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		flex-wrap: wrap;
	}

	.brand {
		font-weight: 700;
		font-size: 1.15rem;
		color: #fff;
		text-decoration: none;
	}

	.nav-links {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		flex-wrap: wrap;
	}

	.nav-links a {
		color: #cbd5e1;
		padding: 0.35rem 0.65rem;
		border-radius: 6px;
		font-size: 0.92rem;
		text-decoration: none;
	}

	.nav-links a:hover,
	.nav-links a.aktif {
		background-color: #1e293b;
		color: #fff;
	}

	.nav-user {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		font-size: 0.88rem;
	}

	.user-info {
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
		color: #e2e8f0;
	}

	.role-badge {
		background-color: #334155;
		color: #f8fafc;
		padding: 0.12rem 0.45rem;
		border-radius: 999px;
		font-size: 0.75rem;
		text-transform: uppercase;
	}

	.btn-keluar {
		background-color: #dc2626;
		color: #fff;
		border: none;
		padding: 0.35rem 0.75rem;
		border-radius: 6px;
		font-size: 0.85rem;
		font-weight: 600;
		cursor: pointer;
	}

	.btn-keluar:hover {
		background-color: #b91c1c;
	}
</style>
