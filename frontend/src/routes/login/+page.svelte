<script lang="ts">
	import { goto } from '$app/navigation';
	import { ApiError } from '#lib/api.ts';
	import { login, sudahLogin } from '#lib/auth.svelte.ts';
	import AlertBanner from '#lib/components/AlertBanner.svelte';
	import { validasiLogin } from '#lib/validators.ts';
	import { onMount } from 'svelte';

	let email = $state('');
	let password = $state('');
	let sedangMengirim = $state(false);
	let pesanGalat = $state('');
	let daftarGalat = $state<string[]>([]);

	onMount(() => {
		if (sudahLogin()) {
			goto('/buku');
		}
	});

	async function handleSubmit(event: SubmitEvent) {
		event.preventDefault();
		pesanGalat = '';
		daftarGalat = [];

		// Validasi sisi klien sebelum mengirim request ke API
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
			} else {
				pesanGalat = 'Terjadi kesalahan saat masuk.';
			}
		} finally {
			sedangMengirim = false;
		}
	}
</script>

<section class="auth-card card">
	<h1>Masuk ke Sistem Perpustakaan</h1>
	<p class="muted">Gunakan email dan password akun perpustakaan Anda.</p>

	<AlertBanner
		jenis="galat"
		pesan={pesanGalat}
		{daftarGalat}
		onTutup={() => {
			pesanGalat = '';
			daftarGalat = [];
		}}
	/>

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
			<label for="password">Password</label>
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

	<p class="muted auth-footer">
		Belum punya akun? <a href="/register">Daftar di sini</a>
	</p>
</section>

<style>
	.auth-card {
		max-width: 440px;
		margin: 1.5rem auto;
	}

	.auth-footer {
		margin-top: 1rem;
		margin-bottom: 0;
	}
</style>
