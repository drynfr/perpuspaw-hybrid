<script lang="ts">
	import { goto } from '$app/navigation';
	import {
		ApiError,
		getAuthSettingsApi,
		resendVerificationApi,
		verifyEmailApi,
		type AuthSettingsPayload
	} from '#lib/api.ts';
	import { register, simpanSesi, sudahLogin } from '#lib/auth.svelte.ts';
	import AlertBanner from '#lib/components/AlertBanner.svelte';
	import PasswordInput from '#lib/components/PasswordInput.svelte';
	import { validasiRegister } from '#lib/validators.ts';
	import { onMount } from 'svelte';

	let nama = $state('');
	let email = $state('');
	let password = $state('');
	let konfirmasiPassword = $state('');
	let sedangMengirim = $state(false);
	let pesanSukses = $state('');
	let pesanGalat = $state('');
	let daftarGalat = $state<string[]>([]);

	let pengaturan = $state<AuthSettingsPayload | null>(null);
	let tahapVerifikasi = $state(false);
	let emailTertunda = $state('');
	let kodeOtp = $state('');
	let sedangKirimUlang = $state(false);

	onMount(async () => {
		if (sudahLogin()) {
			goto('/buku');
			return;
		}
		try {
			pengaturan = await getAuthSettingsApi();
		} catch {
			pengaturan = null;
		}
	});

	async function handleSubmit(event: SubmitEvent) {
		event.preventDefault();
		pesanSukses = '';
		pesanGalat = '';
		daftarGalat = [];

		const galatValidasi = validasiRegister(nama, email, password);
		if (password !== konfirmasiPassword) {
			galatValidasi.push('Konfirmasi password tidak cocok dengan password.');
		}
		if (galatValidasi.length > 0) {
			daftarGalat = galatValidasi;
			return;
		}

		sedangMengirim = true;
		try {
			const hasil = await register(nama.trim(), email.trim(), password);
			if (hasil.requiresVerification) {
				emailTertunda = hasil.email;
				tahapVerifikasi = true;
				pesanSukses = `Kode OTP 6 digit telah dikirim dari ${pengaturan?.senderAddress ?? 'noreply@drynfr.my.id'} ke ${hasil.email}.`;
				password = '';
				konfirmasiPassword = '';
			} else {
				pesanSukses = 'Pendaftaran berhasil! Silakan masuk dengan akun baru Anda.';
				nama = '';
				email = '';
				password = '';
				konfirmasiPassword = '';
			}
		} catch (err) {
			if (err instanceof ApiError) {
				pesanGalat = err.message;
				daftarGalat = err.errors.map((e) => `${e.field}: ${e.message}`);
			} else {
				pesanGalat = 'Terjadi kesalahan saat mendaftar.';
			}
		} finally {
			sedangMengirim = false;
		}
	}

	async function handleVerifikasiOtp(event: SubmitEvent) {
		event.preventDefault();
		pesanGalat = '';
		pesanSukses = '';

		if (!/^\d{6}$/.test(kodeOtp.trim())) {
			pesanGalat = 'Kode OTP harus berupa 6 digit angka.';
			return;
		}

		sedangMengirim = true;
		try {
			const sesi = await verifyEmailApi(emailTertunda, kodeOtp.trim());
			simpanSesi(sesi);
			await goto('/buku');
		} catch (err) {
			pesanGalat = err instanceof ApiError ? err.message : 'Verifikasi OTP gagal.';
		} finally {
			sedangMengirim = false;
		}
	}

	async function handleKirimUlangOtp() {
		pesanGalat = '';
		pesanSukses = '';
		sedangKirimUlang = true;
		try {
			await resendVerificationApi(emailTertunda);
			pesanSukses = `Kode OTP baru telah dikirim ke ${emailTertunda}.`;
		} catch (err) {
			pesanGalat = err instanceof ApiError ? err.message : 'Gagal mengirim ulang OTP.';
		} finally {
			sedangKirimUlang = false;
		}
	}
</script>

<section class="auth-card card">
	<h1>{tahapVerifikasi ? 'Verifikasi Email' : 'Daftar Akun Anggota'}</h1>
	<p class="muted">
		{#if tahapVerifikasi}
			Masukkan kode OTP 6 digit yang dikirim ke <strong>{emailTertunda}</strong>.
		{:else}
			Buat akun baru untuk mengakses katalog dan peminjaman buku.
		{/if}
	</p>

	{#if !tahapVerifikasi && pengaturan?.emailAuthEnabled}
		<p class="email-mode-note">
			Verifikasi email aktif: gunakan alamat email valid untuk menerima kode OTP dari
			<code>{pengaturan.senderAddress}</code>.
		</p>
	{/if}

	<AlertBanner jenis="sukses" pesan={pesanSukses} onTutup={() => (pesanSukses = '')} />

	<AlertBanner
		jenis="galat"
		pesan={pesanGalat}
		{daftarGalat}
		onTutup={() => {
			pesanGalat = '';
			daftarGalat = [];
		}}
	/>

	{#if tahapVerifikasi}
		<form onsubmit={handleVerifikasiOtp} novalidate>
			<div class="form-group">
				<label for="otp-verif">Kode OTP (6 Digit)</label>
				<input
					id="otp-verif"
					type="text"
					inputmode="numeric"
					maxlength="6"
					bind:value={kodeOtp}
					placeholder="123456"
					autocomplete="one-time-code"
					disabled={sedangMengirim}
				/>
			</div>

			<div class="btn-row">
				<button type="submit" class="btn" disabled={sedangMengirim}>
					{sedangMengirim ? 'Memverifikasi...' : 'Verifikasi & Masuk'}
				</button>
				<button
					type="button"
					class="btn btn-secondary"
					onclick={handleKirimUlangOtp}
					disabled={sedangKirimUlang || sedangMengirim}
				>
					{sedangKirimUlang ? 'Mengirim...' : 'Kirim Ulang OTP'}
				</button>
			</div>
		</form>
	{:else}
		<form onsubmit={handleSubmit} novalidate>
			<div class="form-group">
				<label for="nama">Nama Lengkap</label>
				<input
					id="nama"
					type="text"
					bind:value={nama}
					placeholder="Nama lengkap Anda"
					autocomplete="name"
					disabled={sedangMengirim}
				/>
			</div>

			<div class="form-group">
				<label for="email">Email</label>
				<input
					id="email"
					type="email"
					bind:value={email}
					placeholder="nama@email.com"
					autocomplete="email"
					disabled={sedangMengirim}
				/>
			</div>

			<div class="form-group">
				<label for="password">Password</label>
				<PasswordInput
					id="password"
					bind:value={password}
					placeholder="Minimal 8 karakter"
					autocomplete="new-password"
					disabled={sedangMengirim}
				/>
			</div>

			<div class="form-group">
				<label for="konfirmasi-password">Konfirmasi Password</label>
				<PasswordInput
					id="konfirmasi-password"
					bind:value={konfirmasiPassword}
					placeholder="Ketik ulang password"
					autocomplete="new-password"
					disabled={sedangMengirim}
				/>
			</div>

			<button type="submit" class="btn" disabled={sedangMengirim}>
				{sedangMengirim ? 'Mendaftarkan...' : 'Daftar'}
			</button>
		</form>
	{/if}

	<p class="muted auth-footer">
		Sudah punya akun? <a href="/login">Masuk di sini</a>
	</p>
</section>

<style>
	.auth-card {
		max-width: 440px;
		margin: 1.5rem auto;
	}

	.email-mode-note {
		font-size: 0.86rem;
		padding: 0.65rem 0.85rem;
		border-radius: var(--radius-md, 8px);
		border: 1px solid var(--border-color, #e5e7eb);
		background: var(--surface-subtle, #f9fafb);
		margin: 0.5rem 0 1rem;
	}

	.btn-row {
		display: flex;
		gap: 0.5rem;
		flex-wrap: wrap;
	}

	.auth-footer {
		margin-top: 1rem;
		margin-bottom: 0;
	}
</style>
