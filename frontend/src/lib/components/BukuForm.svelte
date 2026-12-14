<script lang="ts">
	import type { Buku } from '#lib/api.ts';
	import AlertBanner from '#lib/components/AlertBanner.svelte';
	import { validasiBuku } from '#lib/validators.ts';

	interface Props {
		bukuEdit?: Buku | null;
		sedangMengirim?: boolean;
		sorotKey?: number;
		onSimpan: (data: { judul: string; penulis: string; isbn: string; stok: number }) => Promise<void> | void;
		onBatal?: () => void;
	}

	let {
		bukuEdit = null,
		sedangMengirim = false,
		sorotKey = 0,
		onSimpan,
		onBatal
	}: Props = $props();

	let judul = $state('');
	let penulis = $state('');
	let isbn = $state('');
	let stok = $state<number | string>(1);
	let galatForm = $state<string[]>([]);
	let sedangSorot = $state(false);

	let sedangEdit = $derived(bukuEdit !== null);

	// Picu animasi berkedip saat tombol Ubah ditekan
	$effect(() => {
		if (sorotKey > 0) {
			sedangSorot = false;
			const mulaiTimer = setTimeout(() => {
				sedangSorot = true;
			}, 10);
			const selesaiTimer = setTimeout(() => {
				sedangSorot = false;
			}, 1600);
			return () => {
				clearTimeout(mulaiTimer);
				clearTimeout(selesaiTimer);
			};
		}
	});

	// Sinkronkan isi form saat buku yang dipilih untuk diubah berganti
	$effect(() => {
		if (bukuEdit) {
			judul = bukuEdit.judul;
			penulis = bukuEdit.penulis;
			isbn = bukuEdit.isbn;
			stok = bukuEdit.stok;
			galatForm = [];
		} else {
			judul = '';
			penulis = '';
			isbn = '';
			stok = 1;
			galatForm = [];
		}
	});

	async function handleSubmit(event: SubmitEvent) {
		event.preventDefault();
		galatForm = [];

		const hasilValidasi = validasiBuku(judul, penulis, isbn, stok);
		if (hasilValidasi.length > 0) {
			galatForm = hasilValidasi;
			return;
		}

		await onSimpan({
			judul: judul.trim(),
			penulis: penulis.trim(),
			isbn: isbn.trim(),
			stok: Number(stok)
		});

		if (!sedangEdit) {
			judul = '';
			penulis = '';
			isbn = '';
			stok = 1;
		}
	}
</script>

<div class="card buku-form-card" class:sorot-kedip={sedangSorot}>
	<h2>{sedangEdit ? 'Ubah Data Buku' : 'Tambah Buku Baru'}</h2>

	<AlertBanner jenis="galat" daftarGalat={galatForm} onTutup={() => (galatForm = [])} />

	<form onsubmit={handleSubmit} novalidate>
		<div class="form-row">
			<div class="form-group">
				<label for="judul">Judul Buku</label>
				<input
					id="judul"
					type="text"
					bind:value={judul}
					placeholder="Contoh: Pemrograman Web Modern"
					disabled={sedangMengirim}
				/>
			</div>

			<div class="form-group">
				<label for="penulis">Penulis</label>
				<input
					id="penulis"
					type="text"
					bind:value={penulis}
					placeholder="Nama penulis"
					disabled={sedangMengirim}
				/>
			</div>
		</div>

		<div class="form-row">
			<div class="form-group">
				<label for="isbn">ISBN</label>
				<input
					id="isbn"
					type="text"
					bind:value={isbn}
					placeholder="Minimal 5 karakter"
					disabled={sedangMengirim}
				/>
			</div>

			<div class="form-group">
				<label for="stok">Stok</label>
				<input
					id="stok"
					type="number"
					min="0"
					step="1"
					bind:value={stok}
					disabled={sedangMengirim}
				/>
			</div>
		</div>

		<div class="aksi-form">
			<button type="submit" class="btn" disabled={sedangMengirim}>
				{#if sedangMengirim}
					Menyimpan...
				{:else}
					{sedangEdit ? 'Simpan Perubahan' : 'Tambah Buku'}
				{/if}
			</button>

			{#if sedangEdit && onBatal}
				<button type="button" class="btn btn-secondary" onclick={onBatal} disabled={sedangMengirim}>
					Batal
				</button>
			{/if}
		</div>
	</form>
</div>

<style>
	.buku-form-card h2 {
		font-size: 1.15rem;
		margin-bottom: 0.9rem;
	}

	.aksi-form {
		display: flex;
		gap: 0.5rem;
		flex-wrap: wrap;
	}

	.sorot-kedip {
		animation: kedip-sorot 0.5s ease-in-out 3;
	}

	@keyframes kedip-sorot {
		0%,
		100% {
			border-color: var(--border);
			box-shadow: 0 1px 2px rgba(0, 0, 0, 0.04);
			background-color: var(--surface);
		}
		50% {
			border-color: var(--primary);
			box-shadow: 0 0 0 4px rgba(99, 102, 241, 0.28);
			background-color: var(--surface-tint);
		}
	}
</style>
