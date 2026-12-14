<script lang="ts">
	interface Props {
		id: number;
		judul: string;
		penulis: string;
		stok?: number;
		tampilkanStok?: boolean;
		ukuran?: 'sm' | 'md' | 'lg';
	}

	let {
		id,
		judul,
		penulis,
		stok = 0,
		tampilkanStok = true,
		ukuran = 'md'
	}: Props = $props();

	// Palet sampul buku deterministik merujuk dek hero Figma Books Store
	const PALET = [
		{ bg: '#4f46e5', accent: '#818cf8', spine: '#312e81' },
		{ bg: '#0ab86f', accent: '#6ee7b7', spine: '#065f46' },
		{ bg: '#008cff', accent: '#7dd3fc', spine: '#075985' },
		{ bg: '#d37a07', accent: '#fcd34d', spine: '#78350f' },
		{ bg: '#ce1111', accent: '#fca5a5', spine: '#7f1d1d' },
		{ bg: '#0f766e', accent: '#5eead4', spine: '#134e4a' }
	];

	let warna = $derived(PALET[Math.abs(id) % PALET.length]);
	let inisial = $derived(
		judul
			.trim()
			.split(/\s+/)
			.slice(0, 2)
			.map((k) => k[0]?.toUpperCase() ?? '')
			.join('')
	);
</script>

<div
	class="cover-stage cover-{ukuran}"
	style="--cover-bg: {warna.bg}; --cover-accent: {warna.accent}; --cover-spine: {warna.spine};"
>
	<div class="book-folio" aria-hidden="true">
		<div class="book-spine"></div>
		<div class="book-face">
			<div class="book-mark">{inisial || 'BK'}</div>
			<div class="book-title-mini">{judul}</div>
			<div class="book-author-mini">{penulis}</div>
		</div>
	</div>

	{#if tampilkanStok}
		<span class="stok-pill {stok > 0 ? 'stok-ada' : 'stok-habis'}">
			{stok > 0 ? `${stok} stok` : 'Habis'}
		</span>
	{/if}
</div>

<style>
	.cover-stage {
		position: relative;
		width: 100%;
		aspect-ratio: 4 / 3;
		background: linear-gradient(145deg, #f8fafc 0%, #e0e7ff 100%);
		border-radius: 10px;
		overflow: hidden;
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 0.9rem;
	}

	.cover-sm {
		aspect-ratio: 3 / 4;
		padding: 0.65rem;
	}

	.cover-lg {
		aspect-ratio: 4 / 4.4;
		max-width: 280px;
		padding: 1.25rem;
	}

	.book-folio {
		position: relative;
		width: 68%;
		max-width: 150px;
		aspect-ratio: 3 / 4.1;
		border-radius: 3px 9px 9px 3px;
		background: var(--cover-bg);
		color: #ffffff;
		display: flex;
		overflow: hidden;
		box-shadow:
			0 12px 24px -8px rgba(15, 23, 42, 0.35),
			-4px 0 0 rgba(0, 0, 0, 0.08);
	}

	.cover-lg .book-folio {
		width: 78%;
		max-width: 200px;
	}

	.book-spine {
		width: 11px;
		flex-shrink: 0;
		background: var(--cover-spine);
		border-right: 1px solid rgba(255, 255, 255, 0.16);
	}

	.book-face {
		flex: 1;
		padding: 0.7rem 0.65rem;
		display: flex;
		flex-direction: column;
		justify-content: space-between;
		background: radial-gradient(circle at 100% 0%, rgba(255, 255, 255, 0.22), transparent 58%);
	}

	.book-mark {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 28px;
		height: 28px;
		border-radius: 6px;
		background: rgba(255, 255, 255, 0.2);
		font-size: 0.72rem;
		font-weight: 800;
		letter-spacing: 0.04em;
	}

	.book-title-mini {
		font-size: 0.75rem;
		font-weight: 700;
		line-height: 1.25;
		display: -webkit-box;
		line-clamp: 3;
		-webkit-line-clamp: 3;
		-webkit-box-orient: vertical;
		overflow: hidden;
	}

	.cover-lg .book-title-mini {
		font-size: 0.92rem;
	}

	.book-author-mini {
		font-size: 0.64rem;
		opacity: 0.9;
		border-top: 1px solid rgba(255, 255, 255, 0.28);
		padding-top: 0.35rem;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	/* Badge stok kiri-bawah mengadaptasi tag harga kartu buku Figma Books Store */
	.stok-pill {
		position: absolute;
		left: 0;
		bottom: 12px;
		padding: 0.22rem 0.65rem;
		border-radius: 0 6px 6px 0;
		font-size: 0.8rem;
		font-weight: 700;
		box-shadow: 0 2px 6px rgba(15, 23, 42, 0.12);
	}

	.stok-ada {
		background: var(--surface-tint);
		color: var(--primary-strong);
	}

	.stok-habis {
		background: #fef3c7;
		color: #92400e;
	}
</style>
