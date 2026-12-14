<script lang="ts">
	import '../app.css';
	import favicon from '#lib/assets/favicon.svg';
	import Navbar from '#lib/components/Navbar.svelte';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<title>PerpusPAW — Perpustakaan Kampus Hybrid</title>
</svelte:head>

<Navbar judulAplikasi="PerpusPAW" />

<main class="container">
	{@render children()}
</main>

<footer class="site-footer">
	<div class="footer-inner">
		<div class="footer-grid">
			<div>
				<h3 class="footer-brand">PerpusPAW</h3>
				<p class="footer-desc">
					Sistem perpustakaan kampus hybrid berbasis SvelteKit SPA, Express PostgreSQL, dan
					Capacitor Android.
				</p>
			</div>
			<div>
				<h4>Navigasi Cepat</h4>
				<ul class="footer-links">
					<li><a href="/">Beranda</a></li>
					<li><a href="/buku">Katalog Buku</a></li>
					<li><a href="/peminjaman">Peminjaman</a></li>
				</ul>
			</div>
			<div>
				<h4>Teknologi &amp; Lisensi</h4>
				<p class="footer-desc">
					SvelteKit 3, TypeORM PostgreSQL, Capacitor Android (GPS &amp; Kamera Belakang), berlisensi
					open-source MIT.
				</p>
			</div>
		</div>

		<div class="footer-bottom">
			© 2026 PerpusPAW — Dary Ahnaf Risqullah (MIT License).
		</div>
	</div>
</footer>

<style>
	.site-footer {
		background: var(--footer-bg);
		color: #f4f4f5;
		margin-top: auto;
		padding: 2rem max(1rem, env(safe-area-inset-left, 0px))
			max(1.5rem, env(safe-area-inset-bottom, 0px))
			max(1rem, env(safe-area-inset-right, 0px));
	}

	.footer-inner {
		max-width: 1120px;
		margin: 0 auto;
	}

	.footer-grid {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
		gap: 1.5rem;
		padding-bottom: 1.5rem;
	}

	.footer-brand,
	.site-footer h4 {
		color: #ffffff;
		margin: 0 0 0.5rem;
		font-size: 1rem;
	}

	.footer-brand {
		font-size: 1.25rem;
	}

	.footer-desc {
		color: #d4d4d8;
		font-size: 0.86rem;
		margin: 0;
		line-height: 1.6;
	}

	.footer-links {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 0.35rem;
	}

	.footer-links a {
		color: #e4e4e7;
		font-size: 0.88rem;
	}

	.footer-links a:hover {
		color: #a5b4fc;
	}

	/* Pemisah putus-putus #eef2ff selaras dengan footer Figma Books Store */
	.footer-bottom {
		border-top: 1px dashed rgba(238, 242, 255, 0.4);
		padding-top: 1rem;
		text-align: center;
		font-size: 0.84rem;
		color: #a1a1aa;
	}
</style>
