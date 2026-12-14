<script lang="ts">
	import { page } from '$app/state';
	import { auth, logout } from '#lib/auth.svelte.ts';

	interface Props {
		judulAplikasi?: string;
	}

	let { judulAplikasi = 'PerpusPAW' }: Props = $props();

	let menuTerbuka = $state(false);
	let pathAktif = $derived(page.url.pathname);

	// Tutup menu mobile otomatis saat berpindah halaman
	$effect(() => {
		pathAktif;
		menuTerbuka = false;
	});
</script>

<header class="site-header">
	<div class="header-inner">
		<a href="/" class="brand">
			<span class="brand-icon" aria-hidden="true">
				<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2">
					<path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
				</svg>
			</span>
			<span>{judulAplikasi}</span>
		</a>

		<button
			type="button"
			class="menu-toggle"
			aria-expanded={menuTerbuka}
			aria-controls="nav-utama"
			aria-label={menuTerbuka ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
			onclick={() => (menuTerbuka = !menuTerbuka)}
		>
			<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
				{#if menuTerbuka}
					<path d="M18 6 6 18M6 6l12 12" />
				{:else}
					<path d="M4 6h16M4 12h16M4 18h16" />
				{/if}
			</svg>
			<span>Menu</span>
		</button>

		<nav id="nav-utama" class="site-nav" class:terbuka={menuTerbuka} aria-label="Navigasi utama">
			<ul class="nav-list">
				<li>
					<a href="/" aria-current={pathAktif === '/' ? 'page' : undefined}>Beranda</a>
				</li>

				{#if auth.token}
					<li>
						<a href="/buku" aria-current={pathAktif.startsWith('/buku') ? 'page' : undefined}>
							Katalog Buku
						</a>
					</li>
					<li>
						<a
							href="/peminjaman"
							aria-current={pathAktif.startsWith('/peminjaman') ? 'page' : undefined}
						>
							Peminjaman
						</a>
					</li>
					{#if auth.user?.role === 'admin'}
						<li>
							<a href="/anggota" aria-current={pathAktif.startsWith('/anggota') ? 'page' : undefined}>
								Anggota
							</a>
						</li>
					{/if}
				{:else}
					<li>
						<a href="/login" aria-current={pathAktif === '/login' ? 'page' : undefined}>Masuk</a>
					</li>
					<li>
						<a
							href="/register"
							class="nav-cta"
							aria-current={pathAktif === '/register' ? 'page' : undefined}
						>
							Daftar Akun
						</a>
					</li>
				{/if}
			</ul>

			{#if auth.token && auth.user}
				<div class="nav-user">
					<span class="user-chip">
						<span class="user-name">{auth.user.nama}</span>
						<span class="badge badge-info">{auth.user.role}</span>
					</span>
					<button type="button" class="btn btn-danger btn-sm" onclick={logout}>Keluar</button>
				</div>
			{/if}
		</nav>
	</div>
</header>

<style>
	.site-header {
		position: sticky;
		top: 0;
		z-index: 40;
		background: rgba(255, 255, 255, 0.94);
		backdrop-filter: blur(10px);
		border-bottom: 1px solid var(--border);
		padding-top: env(safe-area-inset-top, 0px);
	}

	.header-inner {
		max-width: 1120px;
		margin: 0 auto;
		padding: 0.65rem max(1rem, env(safe-area-inset-left, 0px)) 0.65rem
			max(1rem, env(safe-area-inset-right, 0px));
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		flex-wrap: wrap;
	}

	.brand {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		font-weight: 800;
		font-size: 1.2rem;
		color: var(--ink-hero);
		text-decoration: none;
		letter-spacing: -0.02em;
	}

	.brand:hover {
		text-decoration: none;
	}

	.brand-icon {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 34px;
		height: 34px;
		border-radius: 8px;
		background: var(--surface-tint);
		color: var(--primary-strong);
	}

	.menu-toggle {
		display: none;
		align-items: center;
		gap: 0.35rem;
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: 8px;
		padding: 0.4rem 0.7rem;
		font-size: 0.88rem;
		font-weight: 600;
		color: var(--ink-hero);
		cursor: pointer;
	}

	.site-nav {
		display: flex;
		align-items: center;
		gap: 1.25rem;
		flex-wrap: wrap;
	}

	.nav-list {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		align-items: center;
		gap: 0.35rem;
		flex-wrap: wrap;
	}

	.nav-list a {
		display: inline-flex;
		align-items: center;
		padding: 0.4rem 0.7rem;
		color: var(--ink-hero);
		font-size: 0.9rem;
		font-weight: 600;
		border-bottom: 2px solid transparent;
		text-decoration: none;
		transition: color 0.15s ease, border-color 0.15s ease;
	}

	.nav-list a:hover {
		color: var(--primary-strong);
		text-decoration: none;
	}

	/* Indikator halaman aktif (warna + garis bawah 2px agar patuh WCAG 1.4.1) */
	.nav-list a[aria-current='page'] {
		color: var(--primary-strong);
		border-bottom-color: var(--primary-strong);
	}

	.nav-list a.nav-cta {
		background: var(--primary);
		color: #ffffff;
		border-radius: 6px;
		border-bottom: none;
		padding: 0.42rem 0.85rem;
	}

	.nav-list a.nav-cta:hover {
		background: var(--primary-strong);
		color: #ffffff;
	}

	.nav-user {
		display: flex;
		align-items: center;
		gap: 0.65rem;
		padding-left: 0.75rem;
		border-left: 1px solid var(--border);
	}

	.user-chip {
		display: inline-flex;
		align-items: center;
		gap: 0.45rem;
		font-size: 0.86rem;
		color: var(--text);
	}

	.user-name {
		font-weight: 600;
		max-width: 150px;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	@media (max-width: 760px) {
		.menu-toggle {
			display: inline-flex;
		}

		.site-nav {
			display: none;
			width: 100%;
			flex-direction: column;
			align-items: stretch;
			gap: 0.75rem;
			padding-top: 0.75rem;
			border-top: 1px solid var(--border);
		}

		.site-nav.terbuka {
			display: flex;
		}

		.nav-list {
			flex-direction: column;
			align-items: stretch;
			gap: 0.25rem;
		}

		.nav-list a {
			border-bottom: none;
			border-left: 3px solid transparent;
			border-radius: 6px;
			padding: 0.55rem 0.75rem;
		}

		.nav-list a[aria-current='page'] {
			background: var(--surface-tint);
			border-left-color: var(--primary-strong);
		}

		.nav-user {
			border-left: none;
			border-top: 1px solid var(--border);
			padding-left: 0;
			padding-top: 0.75rem;
			justify-content: space-between;
		}
	}
</style>
