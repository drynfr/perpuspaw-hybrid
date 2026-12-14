<script lang="ts">
	import { goto } from '$app/navigation';
	import { ApiError, resendVerificationApi, verifyEmailApi } from '#lib/api.ts';
	import { login, simpanSesi, sudahLogin } from '#lib/auth.svelte.ts';
	import AlertBanner from '#lib/components/AlertBanner.svelte';
	import { validasiLogin } from '#lib/validators.ts';
	import { onMount } from 'svelte';

	let email = $state('');
	let password = $state('');
	let sedangMengirim = $state(false);
	let pesanSukses = $state('');
	let pesanGalat = $state('');
	let daftarGalat = $state<string[]>([]);

	let butuhVerifikasi = $state(false);
	let kodeOtp = $state('');
	let sedangKirimUlang = $state(false);

	onMount(() => {
		if (sudahLogin()) {
			goto('/buku');
		}
	});

	async function handleSubmit(event: SubmitEvent) {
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
			const sesi = await verifyEmailApi(email.trim(), kodeOtp.trim());
			simpanSesi(sesi);
			await goto('/buku');
		} catch (err) {
			pesanGalat = err instanceof ApiError ? err.message : 'Verifikasi OTP gagal.';
		} finally {
			sedangMengirim = false;
		}
	}

	async function handleKirimUlang() {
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
	<p class="muted">Gunakan email dan password akun perpustakaan Anda.</p>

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
		<form onsubmit={handleVerifikasiOtp} novalidate>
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
					onclick={handleKirimUlang}
					disabled={sedangKirimUlang || sedangMengirim}
				>
					{sedangKirimUlang ? 'Mengirim...' : 'Kirim Ulang OTP'}
				</button>
			</div>
		</form>
	{:else}
		<form onsubmit={handleSubmit} novalidate>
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
				<input
					id="password"
					type="password"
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

	.auth-footer {
		margin-top: 1rem;
		margin-bottom: 0;
	}
</style>
