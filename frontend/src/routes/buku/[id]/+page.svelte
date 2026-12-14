<script lang="ts">
	import { page } from '$app/state';
	import { ApiError, getDetailBukuApi, type Buku } from '#lib/api.ts';
	import AlertBanner from '#lib/components/AlertBanner.svelte';
	import { onMount } from 'svelte';

	let buku = $state<Buku | null>(null);
	let memuat = $state(true);
	let pesanGalat = $state('');

	onMount(async () => {
		const id = Number(page.params.id);
		if (!Number.isInteger(id) || id <= 0) {
			pesanGalat = 'ID buku tidak valid.';
			memuat = false;
			return;
		}

		try {
			buku = await getDetailBukuApi(id);
		} catch (err) {
			pesanGalat = err instanceof ApiError ? err.message : 'Gagal memuat detail buku.';
		} finally {
			memuat = false;
		}
	});
</script>

<section class="card">
	<div class="card-header">
		<h1>Detail Buku</h1>
		<a href="/buku" class="btn btn-secondary">Kembali ke Katalog</a>
	</div>

	{#if memuat}
		<p class="muted">Sedang memuat detail buku...</p>
	{:else if pesanGalat}
		<AlertBanner jenis="galat" pesan={pesanGalat} />
	{:else if buku}
		<dl class="detail-list">
			<dt>ID Buku</dt>
			<dd>{buku.id}</dd>

			<dt>Judul</dt>
			<dd><strong>{buku.judul}</strong></dd>

			<dt>Penulis</dt>
			<dd>{buku.penulis}</dd>

			<dt>ISBN</dt>
			<dd><code>{buku.isbn}</code></dd>

			<dt>Stok Tersedia</dt>
			<dd>
				<span class="badge {buku.stok > 0 ? 'badge-sukses' : 'badge-peringatan'}">
					{buku.stok} eksemplar
				</span>
			</dd>
		</dl>
	{/if}
</section>

<style>
	.detail-list {
		display: grid;
		grid-template-columns: 150px 1fr;
		gap: 0.6rem 1rem;
		margin: 0;
	}

	dt {
		font-weight: 600;
		color: var(--muted);
	}

	dd {
		margin: 0;
	}
</style>
