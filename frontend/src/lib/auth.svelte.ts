import { browser } from '$app/env';
import { goto } from '$app/navigation';
import { loginApi, registerApi, type Anggota } from '#lib/api.ts';

// Baca sesi awal dari localStorage secara aman (hanya di browser)
function bacaUserAwal(): Anggota | null {
	if (!browser) return null;
	const mentah = localStorage.getItem('user');
	if (!mentah) return null;
	try {
		return JSON.parse(mentah) as Anggota;
	} catch {
		localStorage.removeItem('user');
		return null;
	}
}

const tokenAwal = browser ? localStorage.getItem('token') : null;
const userAwal = bacaUserAwal();

// State global autentikasi menggunakan Svelte 5 Runes ($state)
export const auth = $state<{
	token: string | null;
	user: Anggota | null;
}>({
	token: tokenAwal,
	user: userAwal
});

export function sudahLogin(): boolean {
	return Boolean(auth.token);
}

export function adalahAdmin(): boolean {
	return auth.user?.role === 'admin';
}

export async function login(email: string, password: string): Promise<Anggota> {
	const hasil = await loginApi(email, password);
	auth.token = hasil.token;
	auth.user = hasil.anggota;

	if (browser) {
		localStorage.setItem('token', hasil.token);
		localStorage.setItem('user', JSON.stringify(hasil.anggota));
	}

	return hasil.anggota;
}

export async function register(nama: string, email: string, password: string): Promise<Anggota> {
	return registerApi(nama, email, password);
}

export function logout(): void {
	auth.token = null;
	auth.user = null;

	if (browser) {
		localStorage.removeItem('token');
		localStorage.removeItem('user');
	}

	goto('/login');
}
