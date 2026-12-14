<script lang="ts">
	import {
		ApiError,
		getAuthSettingsApi,
		getDaftarAnggotaApi,
		hapusAnggotaApi,
		tambahAnggotaApi,
		ubahAnggotaApi,
		updateAuthSettingsApi,
		type Anggota,
		type AuthSettingsPayload
	} from '#lib/api.ts';
	import { adalahAdmin, auth } from '#lib/auth.svelte.ts';
	import AlertBanner from '#lib/components/AlertBanner.svelte';
	import { validasiAnggota } from '#lib/validators.ts';
	import { onMount } from 'svelte';

	let daftarAnggota = $state<Anggota[]>([]);
	let memuat = $state(true);
	let galatDaftar = $state('');

	let idEdit = $state<number | null>(null);
	let nama = $state('');
	let email = $state('');
	let password = $state('');
	let role = $state<'admin' | 'anggota'>('anggota');

	let galatForm = $state<string[]>([]);
	let sedangMengirim = $state(false);
	let sedangMenghapus = $state<number | null>(null);
	let pesanSukses = $state('');
	let pesanGalat = $state('');

	let authSettings = $state<AuthSettingsPayload | null>(null);
	let sedangUbahSetting = $state(false);

	let sedangEdit = $derived(idEdit !== null);
	let totalAdmin = $derived(daftarAnggota.filter((a) => a.role === 'admin').length);
	let totalAnggotaBiasa = $derived(daftarAnggota.filter((a) => a.role === 'anggota').length);

	let kataKunci = $state('');
	let formCardEl = $state<HTMLDivElement | null>(null);
	let sorotKey = $state(0);
	let sedangSorot = $state(false);

	const PER_HALAMAN = 10;
	let halamanSaatIni = $state(1);

	let anggotaTersaring = $derived.by(() => {
		const kunci = kataKunci.trim().toLowerCase();
		if (!kunci) return daftarAnggota;
		return daftarAnggota.filter(
			(a) =>
				a.nama.toLowerCase().includes(kunci) ||
				a.email.toLowerCase().includes(kunci) ||
				a.role.toLowerCase().includes(kunci)
		);
	});

	let totalHalaman = $derived(Math.max(1, Math.ceil(anggotaTersaring.length / PER_HALAMAN)));
	let anggotaHalamanIni = $derived.by(() => {
		const mulai = (halamanSaatIni - 1) * PER_HALAMAN;
		return anggotaTersaring.slice(mulai, mulai + PER_HALAMAN);
	});
	let daftarNomorHalaman = $derived(
		Array.from({ length: totalHalaman }, (_, idx) => idx + 1)
	);

	// Reset ke halaman 1 saat kata kunci pencarian berubah
	$effect(() => {
		kataKunci;
		halamanSaatIni = 1;
	});

	// Pastikan halaman saat ini tidak melebihi total halaman
	$effect(() => {
		if (halamanSaatIni > totalHalaman) {
			halamanSaatIni = totalHalaman;
		}
	});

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

	async function muatPengaturanAuth() {
		if (!adalahAdmin()) return;
		try {
			authSettings = await getAuthSettingsApi();
		} catch {
			authSettings = null;
		}
	}

	async function handleToggleEmailAuth() {
		if (!authSettings) return;
		pesanSukses = '';
		pesanGalat = '';
		sedangUbahSetting = true;
		try {
			const target = !authSettings.emailAuthEnabled;
			authSettings = await updateAuthSettingsApi(target);
			pesanSukses = target
				? `Mode Email (${authSettings.senderAddress}) AKTIF: registrasi butuh OTP & reset password mandiri tersedia.`
				: 'Mode Email NONAKTIF: anggota baru langsung aktif & reset password wajib via staf perpustakaan.';
		} catch (err) {
			pesanGalat =
				err instanceof ApiError ? err.message : 'Gagal mengubah pengaturan autentikasi email.';
		} finally {
			sedangUbahSetting = false;
		}
	}

	async function muatAnggota() {
		if (!adalahAdmin()) {
			memuat = false;
			return;
		}
		memuat = true;
		galatDaftar = '';
		try {
			daftarAnggota = await getDaftarAnggotaApi();
		} catch (err) {
			galatDaftar = err instanceof ApiError ? err.message : 'Gagal memuat daftar anggota.';
		} finally {
			memuat = false;
		}
	}

	onMount(() => {
		muatAnggota();
		muatPengaturanAuth();
	});

	function mulaiEdit(anggota: Anggota) {
		idEdit = anggota.id;
		nama = anggota.nama;
		email = anggota.email;
		password = '';
		role = anggota.role;
		galatForm = [];
		sorotKey += 1;
		formCardEl?.scrollIntoView({ behavior: 'smooth', block: 'start' });
	}

	function resetForm() {
		idEdit = null;
		nama = '';
		email = '';
		password = '';
		role = 'anggota';
		galatForm = [];
	}

	async function handleSubmit(event: SubmitEvent) {
		event.preventDefault();
		pesanSukses = '';
		pesanGalat = '';
		galatForm = [];

		const wajibPassword = !sedangEdit;
		const hasilValidasi = validasiAnggota(nama, email, password, wajibPassword);
		if (hasilValidasi.length > 0) {
			galatForm = hasilValidasi;
			return;
		}

		sedangMengirim = true;
		try {
			if (sedangEdit && idEdit !== null) {
				const payload: {
					nama: string;
					email: string;
					role: 'admin' | 'anggota';
					password?: string;
				} = {
					nama: nama.trim(),
					email: email.trim(),
					role
				};
				if (password.trim()) {
					payload.password = password;
				}
				const diperbarui = await ubahAnggotaApi(idEdit, payload);
				daftarAnggota = daftarAnggota.map((a) => (a.id === diperbarui.id ? diperbarui : a));
				pesanSukses = `Data anggota "${diperbarui.nama}" berhasil diperbarui.`;
				resetForm();
			} else {
				const baru = await tambahAnggotaApi({
					nama: nama.trim(),
					email: email.trim(),
					password,
					role
				});
				daftarAnggota = [...daftarAnggota, baru];
				pesanSukses = `Anggota "${baru.nama}" berhasil ditambahkan.`;
				resetForm();
			}
		} catch (err) {
			pesanGalat = err instanceof ApiError ? err.message : 'Gagal menyimpan data anggota.';
		} finally {
			sedangMengirim = false;
		}
	}

	async function handleHapus(anggota: Anggota) {
		if (anggota.id === auth.user?.id) {
			pesanGalat = 'Tidak dapat menghapus akun yang sedang digunakan.';
			return;
		}
		if (!confirm(`Yakin ingin menghapus anggota "${anggota.nama}"?`)) return;

		pesanSukses = '';
		pesanGalat = '';
		sedangMenghapus = anggota.id;

		try {
			await hapusAnggotaApi(anggota.id);
			daftarAnggota = daftarAnggota.filter((a) => a.id !== anggota.id);
			if (idEdit === anggota.id) resetForm();
			pesanSukses = `Anggota "${anggota.nama}" berhasil dihapus.`;
		} catch (err) {
			pesanGalat = err instanceof ApiError ? err.message : 'Gagal menghapus anggota.';
		} finally {
			sedangMenghapus = null;
		}
	}
</script>

<section>
	<div class="card-header">
		<div>
			<h1>Manajemen Anggota</h1>
			<p class="muted">Kelola akun anggota dan admin perpustakaan.</p>
		</div>
		{#if adalahAdmin()}
			<button type="button" class="btn btn-secondary" onclick={muatAnggota} disabled={memuat}>
				{memuat ? 'Memuat...' : 'Muat Ulang'}
			</button>
		{/if}
	</div>

	{#if !adalahAdmin()}
		<AlertBanner
			jenis="galat"
			pesan="Akses terbatas: halaman manajemen anggota hanya dapat diakses oleh admin."
		/>
		<a href="/buku" class="btn btn-secondary">Kembali ke Katalog Buku</a>
	{:else}
		<div class="stats-grid">
			<div class="stat-box">
				<div class="stat-label">Total Akun</div>
				<div class="stat-value">{daftarAnggota.length}</div>
			</div>
			<div class="stat-box">
				<div class="stat-label">Admin</div>
				<div class="stat-value">{totalAdmin}</div>
			</div>
			<div class="stat-box">
				<div class="stat-label">Anggota Biasa</div>
				<div class="stat-value">{totalAnggotaBiasa}</div>
			</div>
		</div>

		{#if authSettings}
			<div class="card email-setting-card">
				<div class="setting-header">
					<div>
						<h2>Pengaturan Autentikasi Email ({authSettings.senderAddress})</h2>
						<p class="muted setting-desc">
							{#if authSettings.emailAuthEnabled}
								<strong>ON (Mandiri via Email):</strong> Pendaftaran baru wajib verifikasi OTP 6 digit,
								login dapat memakai OTP email, &amp; anggota bisa reset password sendiri melalui
								<code>{authSettings.senderAddress}</code>.
							{:else}
								<strong>OFF (Manual Staf):</strong> Pendaftaran baru langsung aktif tanpa OTP, login wajib
								menggunakan password, &amp; anggota yang lupa password wajib datang ke meja staf perpustakaan.
							{/if}
						</p>
						{#if !authSettings.emailConfigured}
							<p class="setting-warn">
								Kredensial <code>CF_ACCOUNT_ID</code> / <code>CF_EMAIL_API_TOKEN</code> belum diisi di
								<code>.env</code> server — isi terlebih dahulu sebelum mengaktifkan mode ON.
							</p>
						{/if}
					</div>
					<button
						type="button"
						class="btn {authSettings.emailAuthEnabled ? 'btn-secondary' : ''}"
						onclick={handleToggleEmailAuth}
						disabled={sedangUbahSetting}
					>
						{#if sedangUbahSetting}
							Menyimpan...
						{:else if authSettings.emailAuthEnabled}
							Matikan (Wajib via Staf)
						{:else}
							Aktifkan Mode Email
						{/if}
					</button>
				</div>
			</div>
		{/if}

		<AlertBanner jenis="sukses" pesan={pesanSukses} onTutup={() => (pesanSukses = '')} />
		<AlertBanner jenis="galat" pesan={pesanGalat} onTutup={() => (pesanGalat = '')} />

		<div class="card" bind:this={formCardEl} class:sorot-kedip={sedangSorot}>
			<h2>{sedangEdit ? 'Ubah Data Anggota' : 'Tambah Anggota Baru'}</h2>

			<AlertBanner jenis="galat" daftarGalat={galatForm} onTutup={() => (galatForm = [])} />

			<form onsubmit={handleSubmit} novalidate>
				<div class="form-row">
					<div class="form-group">
						<label for="nama">Nama Lengkap</label>
						<input
							id="nama"
							type="text"
							bind:value={nama}
							placeholder="Nama anggota"
							disabled={sedangMengirim}
						/>
					</div>

					<div class="form-group">
						<label for="email">Email</label>
						<input
							id="email"
							type="email"
							bind:value={email}
							placeholder="email@perpus.test"
							disabled={sedangMengirim}
						/>
					</div>
				</div>

				<div class="form-row">
					<div class="form-group">
						<label for="password">
							Password {sedangEdit ? '(kosongkan jika tidak diubah)' : ''}
						</label>
						<input
							id="password"
							type="password"
							bind:value={password}
							placeholder="Minimal 8 karakter"
							disabled={sedangMengirim}
						/>
					</div>

					<div class="form-group">
						<label for="role">Role</label>
						<select id="role" bind:value={role} disabled={sedangMengirim}>
							<option value="anggota">anggota</option>
							<option value="admin">admin</option>
						</select>
					</div>
				</div>

				<div class="aksi-grup">
					<button type="submit" class="btn" disabled={sedangMengirim}>
						{#if sedangMengirim}
							Menyimpan...
						{:else}
							{sedangEdit ? 'Simpan Perubahan' : 'Tambah Anggota'}
						{/if}
					</button>
					{#if sedangEdit}
						<button type="button" class="btn btn-secondary" onclick={resetForm} disabled={sedangMengirim}>
							Batal
						</button>
					{/if}
				</div>
			</form>
		</div>

		<div class="card">
			<div class="card-header">
				<h2>Daftar Anggota</h2>
				<div class="cari-box">
					<input
						type="search"
						placeholder="Cari nama, email, atau role..."
						bind:value={kataKunci}
						aria-label="Cari anggota"
					/>
				</div>
			</div>

			{#if memuat}
				<p class="muted">Sedang memuat daftar anggota...</p>
			{:else if galatDaftar}
				<AlertBanner jenis="galat" pesan={galatDaftar} />
			{:else if anggotaTersaring.length === 0}
				<p class="muted">
					{kataKunci.trim()
						? 'Tidak ada anggota yang cocok dengan kata kunci.'
						: 'Belum ada data anggota.'}
				</p>
			{:else}
				<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
				<div class="table-wrap table-responsive" tabindex="0" role="region" aria-label="Tabel daftar anggota">
					<table>
						<thead>
							<tr>
								<th>ID</th>
								<th>Nama</th>
								<th>Email</th>
								<th>Role</th>
								<th>Aksi</th>
							</tr>
						</thead>
						<tbody>
							{#each anggotaHalamanIni as item (item.id)}
								<tr>
									<td data-label="ID"><span class="cell-val">#{item.id}</span></td>
									<td data-label="Nama"><strong class="cell-val">{item.nama}</strong></td>
									<td data-label="Email"><span class="cell-val">{item.email}</span></td>
									<td data-label="Role">
										<span class="badge {item.role === 'admin' ? 'badge-info' : 'badge-netral'}">
											{item.role}
										</span>
									</td>
									<td data-label="Aksi">
										<div class="aksi-grup">
											<button
												type="button"
												class="btn btn-secondary btn-sm"
												onclick={() => mulaiEdit(item)}
											>
												Ubah
											</button>
											<button
												type="button"
												class="btn btn-danger btn-sm"
												disabled={sedangMenghapus === item.id || item.id === auth.user?.id}
												onclick={() => handleHapus(item)}
											>
												{sedangMenghapus === item.id ? 'Menghapus...' : 'Hapus'}
											</button>
										</div>
									</td>
								</tr>
							{/each}
						</tbody>
					</table>
				</div>

				{#if totalHalaman > 1}
					<div class="pagination">
						<span class="muted">
							Halaman {halamanSaatIni} dari {totalHalaman} ({anggotaTersaring.length} anggota)
						</span>
						<div class="aksi-grup">
							<button
								type="button"
								class="btn btn-secondary btn-sm"
								disabled={halamanSaatIni === 1}
								onclick={() => (halamanSaatIni -= 1)}
							>
								Sebelumnya
							</button>
							{#each daftarNomorHalaman as nomor (nomor)}
								<button
									type="button"
									class="btn btn-sm {nomor === halamanSaatIni ? '' : 'btn-secondary'}"
									onclick={() => (halamanSaatIni = nomor)}
								>
									{nomor}
								</button>
							{/each}
							<button
								type="button"
								class="btn btn-secondary btn-sm"
								disabled={halamanSaatIni === totalHalaman}
								onclick={() => (halamanSaatIni += 1)}
							>
								Berikutnya
							</button>
						</div>
					</div>
				{/if}
			{/if}
		</div>
	{/if}
</section>

<style>
	.cari-box {
		min-width: 240px;
		flex: 0 1 320px;
	}

	.cari-box input {
		width: 100%;
		padding: 0.5rem 0.75rem;
		border: 1px solid var(--border);
		border-radius: 6px;
		font-size: 0.92rem;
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

	.pagination {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 0.75rem;
		flex-wrap: wrap;
		margin-top: 1rem;
		padding-top: 0.75rem;
		border-top: 1px solid var(--border);
	}

	.email-setting-card {
		margin-bottom: 1.25rem;
	}

	.setting-header {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 1rem;
		flex-wrap: wrap;
	}

	.setting-header h2 {
		margin: 0 0 0.35rem;
		font-size: 1.05rem;
	}

	.setting-desc {
		margin: 0;
		max-width: 620px;
	}

	.setting-warn {
		margin: 0.5rem 0 0;
		font-size: 0.85rem;
		color: #b45309;
	}
</style>
