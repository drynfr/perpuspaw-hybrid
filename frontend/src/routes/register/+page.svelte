<script lang="ts">
	import { goto } from '$app/navigation';
	import { ApiError } from '#lib/api.ts';
	import { register, sudahLogin } from '#lib/auth.svelte.ts';
	import AlertBanner from '#lib/components/AlertBanner.svelte';
	import { validasiRegister } from '#lib/validators.ts';
	import { onMount } from 'svelte';

	let nama = $state('');
	let email = $state('');
	let password = $state('');
	let sedangMengirim = $state(false);
	let pesanSukses = $state('');
	let pesanGalat = $state('');
	let daftarGalat = $state<string[]>([]);

	onMount(() => {
		if (sudahLogin()) {
			goto('/buku');
		}
	});

	async function handleSubmit(event: SubmitEvent) {
		event.preventDefault();
		pesanSukses = '';
		pesanGalat = '';
		daftarGalat = [];

		// Validasi sisi klien sebelum mengirim request ke API
		const galatValidasi = validasiRegister(nama, email, password);
		if (galatValidasi.length > 0) {
			daftarGalat = galatValidasi;
			return;
		}

		sedangMengirim = true;
		try {
			await register(nama.trim(), email.trim(), password);
			pesanSukses = 'Pendaftaran berhasil! Silakan masuk dengan akun baru Anda.';
			nama = '';
			email = '';
			password = '';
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
</script>

<section class="auth-card card">
	<h1>Daftar Akun Anggota</h1>
	<p class="muted">Buat akun baru untuk mengakses katalog dan peminjaman buku.</p>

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
				autocomplete="new-password"
				disabled={sedangMengirim}
			/>
		</div>

		<button type="submit" class="btn" disabled={sedangMengirim}>
			{sedangMengirim ? 'Mendaftarkan...' : 'Daftar'}
		</button>
	</form>

	<p class="muted auth-footer">
		Sudah punya akun? <a href="/login">Masuk di sini</a>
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
