<script lang="ts">
	import { page } from '$app/state';
	import { ApiError, getDetailBukuApi, type Buku } from '#lib/api.ts';
	import AlertBanner from '#lib/components/AlertBanner.svelte';
	import BookCover from '#lib/components/BookCover.svelte';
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
		<div class="detail-grid">
			<div class="detail-cover">
				<BookCover
					id={buku.id}
					judul={buku.judul}
					penulis={buku.penulis}
					stok={buku.stok}
					ukuran="lg"
				/>
			</div>

			<div class="detail-info">
				<h2>{buku.judul}</h2>
				<p class="penulis-detail">Oleh {buku.penulis}</p>

				<dl class="detail-list">
					<dt>ID Buku</dt>
					<dd>#{buku.id}</dd>

					<dt>ISBN</dt>
					<dd><code>{buku.isbn}</code></dd>

					<dt>Stok Tersedia</dt>
					<dd>
						<span class="badge {buku.stok > 0 ? 'badge-sukses' : 'badge-peringatan'}">
							{buku.stok > 0 ? `${buku.stok} eksemplar tersedia` : 'Stok habis'}
						</span>
					</dd>
				</dl>

				<div class="aksi-grup" style="margin-top: 1.25rem;">
					{#if buku.stok > 0}
						<a href="/peminjaman?bukuId={buku.id}" class="btn btn-dark">Pinjam Buku Ini</a>
					{:else}
						<button type="button" class="btn btn-secondary" disabled>Stok Sedang Habis</button>
					{/if}
					<a href="/buku" class="btn btn-secondary">Lihat Koleksi Lain</a>
				</div>
			</div>
		</div>
	{/if}
</section>

<style>
	.detail-grid {
		display: grid;
		grid-template-columns: minmax(200px, 260px) minmax(0, 1fr);
		gap: 1.75rem;
		align-items: start;
	}

	.detail-info h2 {
		margin-bottom: 0.25rem;
		font-size: 1.45rem;
	}

	.penulis-detail {
		margin-top: 0;
		margin-bottom: 1.1rem;
		font-weight: 600;
		color: var(--primary-strong);
	}

	.detail-list {
		display: grid;
		grid-template-columns: 130px 1fr;
		gap: 0.65rem 1rem;
		margin: 0;
		padding: 1rem;
		background: var(--surface-tint);
		border-radius: 10px;
	}

	dt {
		font-weight: 600;
		color: var(--muted);
	}

	dd {
		margin: 0;
	}

	@media (max-width: 640px) {
		.detail-grid {
			grid-template-columns: 1fr;
		}
	}
</style>
