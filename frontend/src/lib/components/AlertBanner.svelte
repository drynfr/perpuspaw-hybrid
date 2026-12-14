<script lang="ts">
	interface Props {
		jenis?: 'sukses' | 'galat' | 'info';
		pesan?: string;
		daftarGalat?: string[];
		onTutup?: () => void;
	}

	let { jenis = 'info', pesan = '', daftarGalat = [], onTutup }: Props = $props();

	let tampil = $derived(Boolean(pesan) || daftarGalat.length > 0);
</script>

{#if tampil}
	<div class="alert alert-{jenis}" role="alert">
		<div class="alert-isi">
			{#if pesan}
				<p class="alert-pesan">{pesan}</p>
			{/if}
			{#if daftarGalat.length > 0}
				<ul class="alert-daftar">
					{#each daftarGalat as item}
						<li>{item}</li>
					{/each}
				</ul>
			{/if}
		</div>
		{#if onTutup}
			<button type="button" class="alert-tutup" onclick={onTutup} aria-label="Tutup pesan">
				×
			</button>
		{/if}
	</div>
{/if}

<style>
	.alert {
		display: flex;
		justify-content: space-between;
		align-items: flex-start;
		gap: 0.75rem;
		padding: 0.75rem 1rem;
		border-radius: 6px;
		margin-bottom: 1rem;
		border: 1px solid transparent;
		font-size: 0.92rem;
	}

	.alert-sukses {
		background-color: #dcfce7;
		border-color: #86efac;
		color: #166534;
	}

	.alert-galat {
		background-color: #fee2e2;
		border-color: #fca5a5;
		color: #991b1b;
	}

	.alert-info {
		background-color: #dbeafe;
		border-color: #93c5fd;
		color: #1e40af;
	}

	.alert-pesan {
		margin: 0;
		font-weight: 500;
	}

	.alert-daftar {
		margin: 0.35rem 0 0;
		padding-left: 1.2rem;
	}

	.alert-tutup {
		background: none;
		border: none;
		color: inherit;
		font-size: 1.25rem;
		line-height: 1;
		cursor: pointer;
		padding: 0 0.25rem;
	}
</style>
