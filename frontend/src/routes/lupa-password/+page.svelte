<script lang="ts">
	import {
		ApiError,
		forgotPasswordApi,
		getAuthSettingsApi,
		resetPasswordApi,
		type AuthSettingsPayload
	} from '#lib/api.ts';
	import AlertBanner from '#lib/components/AlertBanner.svelte';
	import PasswordInput from '#lib/components/PasswordInput.svelte';
	import { onMount } from 'svelte';

	let pengaturan = $state<AuthSettingsPayload | null>(null);
	let memuatPengaturan = $state(true);

	let tahap = $state<'email' | 'otp' | 'selesai'>('email');
	let email = $state('');
	let kodeOtp = $state('');
	let passwordBaru = $state('');
	let konfirmasiPasswordBaru = $state('');
	let sedangMengirim = $state(false);
	let pesanSukses = $state('');
	let pesanGalat = $state('');

	onMount(async () => {
		try {
			pengaturan = await getAuthSettingsApi();
		} catch {
			pengaturan = {
				emailAuthEnabled: false,
				emailConfigured: false,
				senderAddress: 'noreply@drynfr.my.id'
			};
		} finally {
			memuatPengaturan = false;
		}
	});

	async function handleMintaOtp(event: SubmitEvent) {
		event.preventDefault();
		pesanGalat = '';
		pesanSukses = '';

		if (!email.trim() || !email.includes('@')) {
			pesanGalat = 'Masukkan alamat email yang valid.';
			return;
		}

		sedangMengirim = true;
		try {
			await forgotPasswordApi(email.trim());
			pesanSukses =
				'Jika email terdaftar, kode OTP 6 digit telah dikirim ke kotak masuk Anda (berlaku 15 menit).';
			tahap = 'otp';
		} catch (err) {
			pesanGalat =
				err instanceof ApiError ? err.message : 'Gagal mengirim permintaan reset password.';
		} finally {
			sedangMengirim = false;
		}
	}

	async function handleResetPassword(event: SubmitEvent) {
		event.preventDefault();
		pesanGalat = '';
		pesanSukses = '';

		if (!/^\d{6}$/.test(kodeOtp.trim())) {
			pesanGalat = 'Kode OTP harus berupa 6 digit angka.';
			return;
		}
		if (passwordBaru.length < 8) {
			pesanGalat = 'Password baru minimal 8 karakter.';
			return;
		}
		if (passwordBaru !== konfirmasiPasswordBaru) {
			pesanGalat = 'Konfirmasi password baru tidak cocok.';
			return;
		}

		sedangMengirim = true;
		try {
			await resetPasswordApi(email.trim(), kodeOtp.trim(), passwordBaru);
			pesanSukses = 'Password berhasil diubah. Silakan masuk dengan password baru Anda.';
			tahap = 'selesai';
			kodeOtp = '';
			passwordBaru = '';
			konfirmasiPasswordBaru = '';
		} catch (err) {
			pesanGalat = err instanceof ApiError ? err.message : 'Gagal mengubah password.';
		} finally {
			sedangMengirim = false;
		}
	}
</script>

<section class="auth-card card">
	<h1>Lupa Password</h1>

	{#if memuatPengaturan}
		<p class="muted">Memeriksa kebijakan reset password perpustakaan...</p>
	{:else if !pengaturan?.emailAuthEnabled}
		<div class="staff-notice">
			<h2>Reset Password Mandiri Nonaktif</h2>
			<p class="muted">
				Admin perpustakaan saat ini menonaktifkan layanan reset password otomatis melalui email.
				Silakan <strong>datang ke meja staf perpustakaan</strong> dengan membawa kartu identitas
				mahasiswa/anggota untuk dibantu reset password akun Anda.
			</p>
		</div>
		<p class="muted auth-footer">
			<a href="/login">Kembali ke halaman Masuk</a>
		</p>
	{:else}
		<p class="muted">
			Kode OTP 6 digit akan dikirim dari <code>{pengaturan.senderAddress}</code> ke email terdaftar
			Anda.
		</p>

		<AlertBanner jenis="sukses" pesan={pesanSukses} onTutup={() => (pesanSukses = '')} />
		<AlertBanner jenis="galat" pesan={pesanGalat} onTutup={() => (pesanGalat = '')} />

		{#if tahap === 'email'}
			<form onsubmit={handleMintaOtp} novalidate>
				<div class="form-group">
					<label for="reset-email">Email Akun</label>
					<input
						id="reset-email"
						type="email"
						bind:value={email}
						placeholder="nama@email.com"
						autocomplete="email"
						disabled={sedangMengirim}
					/>
				</div>
				<button type="submit" class="btn" disabled={sedangMengirim}>
					{sedangMengirim ? 'Mengirim OTP...' : 'Kirim Kode OTP'}
				</button>
			</form>
		{:else if tahap === 'otp'}
			<form onsubmit={handleResetPassword} novalidate>
				<div class="form-group">
					<label for="otp-code">Kode OTP (6 Digit)</label>
					<input
						id="otp-code"
						type="text"
						inputmode="numeric"
						maxlength="6"
						bind:value={kodeOtp}
						placeholder="123456"
						autocomplete="one-time-code"
						disabled={sedangMengirim}
					/>
				</div>
				<div class="form-group">
					<label for="new-password">Password Baru</label>
					<PasswordInput
						id="new-password"
						bind:value={passwordBaru}
						placeholder="Minimal 8 karakter"
						autocomplete="new-password"
						disabled={sedangMengirim}
					/>
				</div>
				<div class="form-group">
					<label for="confirm-new-password">Konfirmasi Password Baru</label>
					<PasswordInput
						id="confirm-new-password"
						bind:value={konfirmasiPasswordBaru}
						placeholder="Ketik ulang password baru"
						autocomplete="new-password"
						disabled={sedangMengirim}
					/>
				</div>
				<div class="btn-row">
					<button type="submit" class="btn" disabled={sedangMengirim}>
						{sedangMengirim ? 'Menyimpan...' : 'Simpan Password Baru'}
					</button>
					<button
						type="button"
						class="btn btn-secondary"
						onclick={() => {
							tahap = 'email';
							pesanGalat = '';
						}}
						disabled={sedangMengirim}
					>
						Ubah Email
					</button>
				</div>
			</form>
		{:else}
			<a href="/login" class="btn">Masuk Sekarang</a>
		{/if}

		<p class="muted auth-footer">
			Ingat password Anda? <a href="/login">Masuk di sini</a>
		</p>
	{/if}
</section>

<style>
	.auth-card {
		max-width: 460px;
		margin: 1.5rem auto;
	}

	.staff-notice {
		padding: 1rem 1.15rem;
		border-radius: var(--radius-md, 10px);
		border: 1px solid var(--border-color, #e5e7eb);
		background: var(--surface-subtle, #f9fafb);
		margin-top: 0.75rem;
	}

	.staff-notice h2 {
		font-size: 1rem;
		margin: 0 0 0.4rem;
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
