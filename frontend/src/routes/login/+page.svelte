<script lang="ts">
	import { goto } from '$app/navigation';
	import {
		ApiError,
		getAuthSettingsApi,
		requestLoginOtpApi,
		resendVerificationApi,
		verifyEmailApi,
		verifyLoginOtpApi,
		type AuthSettingsPayload
	} from '#lib/api.ts';
	import { login, simpanSesi, sudahLogin } from '#lib/auth.svelte.ts';
	import AlertBanner from '#lib/components/AlertBanner.svelte';
	import PasswordInput from '#lib/components/PasswordInput.svelte';
	import { validasiLogin } from '#lib/validators.ts';
	import { onMount } from 'svelte';

	let email = $state('');
	let password = $state('');
	let sedangMengirim = $state(false);
	let pesanSukses = $state('');
	let pesanGalat = $state('');
	let daftarGalat = $state<string[]>([]);

	let pengaturan = $state<AuthSettingsPayload | null>(null);
	// Saat mode Email ON, default login pakai OTP; user tetap bisa beralih ke password
	let metodeLogin = $state<'password' | 'otp'>('password');
	let tahapOtpLogin = $state<'email' | 'kode'>('email');

	let butuhVerifikasi = $state(false);
	let kodeOtp = $state('');
	let sedangKirimUlang = $state(false);

	onMount(async () => {
		if (sudahLogin()) {
			goto('/buku');
			return;
		}
		try {
			pengaturan = await getAuthSettingsApi();
			if (pengaturan.emailAuthEnabled) {
				metodeLogin = 'otp';
			}
		} catch {
			pengaturan = null;
		}
	});

	async function handleSubmitPassword(event: SubmitEvent) {
		event.preventDefault();
		pesanGalat = '';
		pesanSukses = '';
		daftarGalat = [];

		const galatValidasi = validasiLogin(email, password);
		if (galatValidasi.length > 0) {
			daftarGalat = galatValidasi;
			return;
		}

		sedangMengirim = true;
		try {
			await login(email.trim(), password);
			await goto('/buku');
		} catch (err) {
			if (err instanceof ApiError) {
				pesanGalat = err.message;
				daftarGalat = err.errors.map((e) => `${e.field}: ${e.message}`);
				if (err.code === 'EMAIL_NOT_VERIFIED') {
					butuhVerifikasi = true;
				}
			} else {
				pesanGalat = 'Terjadi kesalahan saat masuk.';
			}
		} finally {
			sedangMengirim = false;
		}
	}

	async function handleMintaOtpLogin(event: SubmitEvent) {
		event.preventDefault();
		pesanGalat = '';
		pesanSukses = '';

		if (!email.trim() || !email.includes('@')) {
			pesanGalat = 'Masukkan alamat email yang valid.';
			return;
		}

		sedangMengirim = true;
		try {
			await requestLoginOtpApi(email.trim());
			tahapOtpLogin = 'kode';
			pesanSukses = `Jika email terdaftar, kode OTP 6 digit telah dikirim dari ${pengaturan?.senderAddress ?? 'noreply@drynfr.my.id'}.`;
		} catch (err) {
			pesanGalat = err instanceof ApiError ? err.message : 'Gagal mengirim kode OTP.';
		} finally {
			sedangMengirim = false;
		}
	}

	async function handleVerifikasiOtpLogin(event: SubmitEvent) {
		event.preventDefault();
		pesanGalat = '';
		pesanSukses = '';

		if (!/^\d{6}$/.test(kodeOtp.trim())) {
			pesanGalat = 'Kode OTP harus berupa 6 digit angka.';
			return;
		}

		sedangMengirim = true;
		try {
			const sesi = await verifyLoginOtpApi(email.trim(), kodeOtp.trim());
			simpanSesi(sesi);
			await goto('/buku');
		} catch (err) {
			pesanGalat = err instanceof ApiError ? err.message : 'Kode OTP tidak valid.';
		} finally {
			sedangMengirim = false;
		}
	}

	async function handleVerifikasiEmail(event: SubmitEvent) {
		event.preventDefault();
		pesanGalat = '';
		pesanSukses = '';

		if (!/^\d{6}$/.test(kodeOtp.trim())) {
			pesanGalat = 'Kode OTP harus berupa 6 digit angka.';
			return;
		}

		sedangMengirim = true;
		try {
			const sesi = await verifyEmailApi(email.trim(), kodeOtp.trim());
			simpanSesi(sesi);
			await goto('/buku');
		} catch (err) {
			pesanGalat = err instanceof ApiError ? err.message : 'Verifikasi OTP gagal.';
		} finally {
			sedangMengirim = false;
		}
	}

	async function handleKirimUlangVerifikasi() {
		pesanGalat = '';
		pesanSukses = '';
		sedangKirimUlang = true;
		try {
			await resendVerificationApi(email.trim());
			pesanSukses = 'Kode OTP baru telah dikirim ke email Anda.';
		} catch (err) {
			pesanGalat = err instanceof ApiError ? err.message : 'Gagal mengirim ulang OTP.';
		} finally {
			sedangKirimUlang = false;
		}
	}
</script>

<section class="auth-card card">
	<h1>Masuk ke Sistem Perpustakaan</h1>
	<p class="muted">
		{#if metodeLogin === 'otp' && pengaturan?.emailAuthEnabled}
			Masuk cepat dengan kode OTP 6 digit dari <code>{pengaturan.senderAddress}</code>.
		{:else}
			Gunakan email dan password akun perpustakaan Anda.
		{/if}
	</p>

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

	{#if butuhVerifikasi}
		<form onsubmit={handleVerifikasiEmail} novalidate>
			<div class="form-group">
				<label for="login-otp">Kode OTP Verifikasi Email ({email.trim()})</label>
				<input
					id="login-otp"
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
					onclick={handleKirimUlangVerifikasi}
					disabled={sedangKirimUlang || sedangMengirim}
				>
					{sedangKirimUlang ? 'Mengirim...' : 'Kirim Ulang OTP'}
				</button>
			</div>
		</form>
	{:else if metodeLogin === 'otp' && pengaturan?.emailAuthEnabled}
		{#if tahapOtpLogin === 'email'}
			<form onsubmit={handleMintaOtpLogin} novalidate>
				<div class="form-group">
					<label for="otp-login-email">Email</label>
					<input
						id="otp-login-email"
						type="email"
						bind:value={email}
						placeholder="nama@email.com"
						autocomplete="email"
						disabled={sedangMengirim}
					/>
				</div>
				<button type="submit" class="btn" disabled={sedangMengirim}>
					{sedangMengirim ? 'Mengirim OTP...' : 'Kirim Kode OTP Masuk'}
				</button>
			</form>
		{:else}
			<form onsubmit={handleVerifikasiOtpLogin} novalidate>
				<div class="form-group">
					<label for="otp-login-code">Kode OTP Masuk ({email.trim()})</label>
					<input
						id="otp-login-code"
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
						onclick={() => {
							tahapOtpLogin = 'email';
							kodeOtp = '';
							pesanGalat = '';
						}}
						disabled={sedangMengirim}
					>
						Ubah Email
					</button>
				</div>
			</form>
		{/if}

		<p class="muted switch-mode">
			<button
				type="button"
				class="link-btn"
				onclick={() => {
					metodeLogin = 'password';
					pesanGalat = '';
					pesanSukses = '';
				}}
			>
				Atau masuk menggunakan password
			</button>
		</p>
	{:else}
		<form onsubmit={handleSubmitPassword} novalidate>
			<div class="form-group">
				<label for="email">Email</label>
				<input
					id="email"
					type="email"
					bind:value={email}
					placeholder="contoh@perpus.test"
					autocomplete="email"
					disabled={sedangMengirim}
				/>
			</div>

			<div class="form-group">
				<div class="label-row">
					<label for="password">Password</label>
					<a href="/lupa-password" class="forgot-link">Lupa password?</a>
				</div>
				<PasswordInput
					id="password"
					bind:value={password}
					placeholder="Minimal 8 karakter"
					autocomplete="current-password"
					disabled={sedangMengirim}
				/>
			</div>

			<button type="submit" class="btn" disabled={sedangMengirim}>
				{sedangMengirim ? 'Memproses...' : 'Masuk'}
			</button>
		</form>

		{#if pengaturan?.emailAuthEnabled}
			<p class="muted switch-mode">
				<button
					type="button"
					class="link-btn"
					onclick={() => {
						metodeLogin = 'otp';
						tahapOtpLogin = 'email';
						kodeOtp = '';
						pesanGalat = '';
						pesanSukses = '';
					}}
				>
					Masuk lebih cepat dengan OTP email
				</button>
			</p>
		{/if}
	{/if}

	<p class="muted auth-footer">
		Belum punya akun? <a href="/register">Daftar di sini</a>
	</p>
</section>

<style>
	.auth-card {
		max-width: 440px;
		margin: 1.5rem auto;
	}

	.label-row {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		gap: 0.5rem;
	}

	.forgot-link {
		font-size: 0.85rem;
	}

	.btn-row {
		display: flex;
		gap: 0.5rem;
		flex-wrap: wrap;
	}

	.switch-mode {
		margin-top: 0.85rem;
		margin-bottom: 0;
	}

	.link-btn {
		background: none;
		border: none;
		padding: 0;
		color: var(--primary, #4f46e5);
		font: inherit;
		font-size: 0.9rem;
		cursor: pointer;
		text-decoration: underline;
	}

	.auth-footer {
		margin-top: 1rem;
		margin-bottom: 0;
	}
</style>
