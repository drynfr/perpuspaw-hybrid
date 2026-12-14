<script lang="ts">
	import '../app.css';
	import favicon from '#lib/assets/favicon.svg';
	import Navbar from '#lib/components/Navbar.svelte';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<title>Sistem Perpustakaan</title>
</svelte:head>

<Navbar judulAplikasi="Sistem Perpustakaan" />

<main class="container">
	{@render children()}
</main>
