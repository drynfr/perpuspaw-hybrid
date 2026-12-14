<script lang="ts">
	import {
		ApiError,
		buatPeminjamanApi,
		getDaftarAnggotaApi,
		getDaftarBukuApi,
		getDaftarPeminjamanApi,
		kembalikanBukuApi,
		type Anggota,
		type Buku,
		type Peminjaman
	} from '#lib/api.ts';
	import { adalahAdmin, auth } from '#lib/auth.svelte.ts';
	import AlertBanner from '#lib/components/AlertBanner.svelte';
	import { validasiPeminjaman } from '#lib/validators.ts';
	import { onMount } from 'svelte';

	let daftarPeminjaman = $state<Peminjaman[]>([]);
	let daftarBuku = $state<Buku[]>([]);
	let daftarAnggota = $state<Anggota[]>([]);

	let memuat = $state(true);
	let galatDaftar = $state('');

	let anggotaId = $state<number | ''>('');
	let bukuId = $state<number | ''>('');
	let galatForm = $state<string[]>([]);
	let sedangMengirim = $state(false);
	let sedangMengembalikan = $state<number | null>(null);

	let pesanSukses = $state('');
	let pesanGalat = $state('');

	// Reaktivitas $derived untuk statistik peminjaman & buku berstok > 0
	let jumlahDipinjam = $derived(
		daftarPeminjaman.filter((p) => p.status === 'dipinjam').length
	);
	let jumlahDikembalikan = $derived(
		daftarPeminjaman.filter((p) => p.status === 'dikembalikan').length
	);
	let bukuTersedia = $derived(daftarBuku.filter((b) => b.stok > 0));

	async function muatSemuaData() {
		memuat = true;
		galatDaftar = '';
		try {
			if (adalahAdmin()) {
				const [peminjaman, buku, anggota] = await Promise.all([
					getDaftarPeminjamanApi(),
					getDaftarBukuApi(),
					getDaftarAnggotaApi()
				]);
				daftarPeminjaman = peminjaman;
				daftarBuku = buku;
				daftarAnggota = anggota;
			} else {
				const [peminjaman, buku] = await Promise.all([
					getDaftarPeminjamanApi(),
					getDaftarBukuApi()
				]);
				daftarPeminjaman = peminjaman;
				daftarBuku = buku;
				daftarAnggota = auth.user ? [auth.user] : [];
				if (auth.user && anggotaId === '') {
					anggotaId = auth.user.id;
				}
			}
		} catch (err) {
			galatDaftar = err instanceof ApiError ? err.message : 'Gagal memuat data peminjaman.';
		} finally {
			memuat = false;
		}
	}

	onMount(() => {
		muatSemuaData();
	});

	async function handleBuatPeminjaman(event: SubmitEvent) {
		event.preventDefault();
		pesanSukses = '';
		pesanGalat = '';
		galatForm = [];

		const hasilValidasi = validasiPeminjaman(anggotaId, bukuId);
		if (hasilValidasi.length > 0) {
			galatForm = hasilValidasi;
			return;
		}

		sedangMengirim = true;
		try {
			const baru = await buatPeminjamanApi({
				anggotaId: Number(anggotaId),
				bukuId: Number(bukuId)
			});
			daftarPeminjaman = [baru, ...daftarPeminjaman];
			// Sinkronkan stok buku terbaru dari response server (-1)
			daftarBuku = daftarBuku.map((b) => (b.id === baru.buku.id ? baru.buku : b));
			bukuId = '';
			pesanSukses = `Peminjaman buku "${baru.buku.judul}" berhasil dicatat (stok tersisa: ${baru.buku.stok}).`;
		} catch (err) {
			pesanGalat = err instanceof ApiError ? err.message : 'Gagal mencatat peminjaman.';
		} finally {
			sedangMengirim = false;
		}
	}

	async function handleKembalikan(item: Peminjaman) {
		pesanSukses = '';
		pesanGalat = '';
		sedangMengembalikan = item.id;

		try {
			const diperbarui = await kembalikanBukuApi(item.id);
			daftarPeminjaman = daftarPeminjaman.map((p) =>
				p.id === diperbarui.id ? diperbarui : p
			);
			// Sinkronkan stok buku terbaru dari response server (+1)
			daftarBuku = daftarBuku.map((b) =>
				b.id === diperbarui.buku.id ? diperbarui.buku : b
			);
			pesanSukses = `Buku "${diperbarui.buku.judul}" telah dikembalikan (stok sekarang: ${diperbarui.buku.stok}).`;
		} catch (err) {
			pesanGalat = err instanceof ApiError ? err.message : 'Gagal mengembalikan buku.';
		} finally {
			sedangMengembalikan = null;
		}
	}

	function formatTanggal(nilai: string | null): string {
		if (!nilai) return '-';
		return new Date(nilai).toLocaleDateString('id-ID', {
			day: '2-digit',
			month: 'short',
			year: 'numeric'
		});
	}
</script>

<section>
	<div class="card-header">
		<div>
			<h1>Manajemen Peminjaman</h1>
			<p class="muted">Catat peminjaman dan pengembalian buku perpustakaan.</p>
		</div>
		<button type="button" class="btn btn-secondary" onclick={muatSemuaData} disabled={memuat}>
			{memuat ? 'Memuat...' : 'Muat Ulang'}
		</button>
	</div>

	<div class="stats-grid">
		<div class="stat-box">
			<div class="stat-label">Total Transaksi</div>
			<div class="stat-value">{daftarPeminjaman.length}</div>
		</div>
		<div class="stat-box">
			<div class="stat-label">Sedang Dipinjam</div>
			<div class="stat-value">{jumlahDipinjam}</div>
		</div>
		<div class="stat-box">
			<div class="stat-label">Sudah Dikembalikan</div>
			<div class="stat-value">{jumlahDikembalikan}</div>
		</div>
	</div>

	<AlertBanner jenis="sukses" pesan={pesanSukses} onTutup={() => (pesanSukses = '')} />
	<AlertBanner jenis="galat" pesan={pesanGalat} onTutup={() => (pesanGalat = '')} />

	<div class="card">
		<h2>Buat Peminjaman Baru</h2>

		<AlertBanner jenis="galat" daftarGalat={galatForm} onTutup={() => (galatForm = [])} />

		<form onsubmit={handleBuatPeminjaman} novalidate>
			<div class="form-row">
				<div class="form-group">
					<label for="anggotaId">Anggota Peminjam</label>
					<select
						id="anggotaId"
						bind:value={anggotaId}
						disabled={sedangMengirim || !adalahAdmin()}
					>
						<option value="">-- Pilih Anggota --</option>
						{#each daftarAnggota as a (a.id)}
							<option value={a.id}>{a.nama} ({a.email})</option>
						{/each}
					</select>
				</div>

				<div class="form-group">
					<label for="bukuId">Buku (Stok Tersedia)</label>
					<select id="bukuId" bind:value={bukuId} disabled={sedangMengirim}>
						<option value="">-- Pilih Buku --</option>
						{#each bukuTersedia as b (b.id)}
							<option value={b.id}>{b.judul} — stok: {b.stok}</option>
						{/each}
					</select>
				</div>
			</div>

			<button type="submit" class="btn" disabled={sedangMengirim || memuat}>
				{sedangMengirim ? 'Memproses...' : 'Pinjam Buku'}
			</button>
		</form>
	</div>

	<div class="card">
		<h2>Daftar Peminjaman</h2>

		{#if memuat}
			<p class="muted">Sedang memuat data peminjaman...</p>
		{:else if galatDaftar}
			<AlertBanner jenis="galat" pesan={galatDaftar} />
		{:else if daftarPeminjaman.length === 0}
			<p class="muted">Belum ada transaksi peminjaman.</p>
		{:else}
			<div class="table-wrap">
				<table>
					<thead>
						<tr>
							<th>ID</th>
							<th>Peminjam</th>
							<th>Buku</th>
							<th>Tgl Pinjam</th>
							<th>Tgl Kembali</th>
							<th>Status</th>
							<th>Aksi</th>
						</tr>
					</thead>
					<tbody>
						{#each daftarPeminjaman as item (item.id)}
							<tr>
								<td>{item.id}</td>
								<td>{item.anggota.nama}</td>
								<td>
									<strong>{item.buku.judul}</strong>
									<div class="muted">Stok saat ini: {item.buku.stok}</div>
								</td>
								<td>{formatTanggal(item.tanggalPinjam)}</td>
								<td>{formatTanggal(item.tanggalKembali)}</td>
								<td>
									<span
										class="badge {item.status === 'dipinjam'
											? 'badge-peringatan'
											: 'badge-sukses'}"
									>
										{item.status}
									</span>
								</td>
								<td>
									{#if item.status === 'dipinjam'}
										<button
											type="button"
											class="btn btn-sm"
											disabled={sedangMengembalikan === item.id}
											onclick={() => handleKembalikan(item)}
										>
											{sedangMengembalikan === item.id ? 'Memproses...' : 'Kembalikan'}
										</button>
									{:else}
										<span class="muted">Selesai</span>
									{/if}
								</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		{/if}
	</div>
</section>
