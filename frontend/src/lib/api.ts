import { browser } from '$app/env';
import { PUBLIC_API_URL } from '$app/env/public';

// Tipe data utama selaras dengan kontrak REST API Tugas 3
export interface FieldError {
	field: string;
	message: string;
}

export interface Anggota {
	id: number;
	nama: string;
	email: string;
	role: 'admin' | 'anggota';
	createdAt?: string;
}

export interface Buku {
	id: number;
	judul: string;
	penulis: string;
	isbn: string;
	stok: number;
}

export interface Peminjaman {
	id: number;
	anggota: Anggota;
	buku: Buku;
	tanggalPinjam: string;
	tanggalKembali: string | null;
	status: 'dipinjam' | 'dikembalikan';
	lokasiPinjam: string | null;
	lokasiKembali: string | null;
	buktiKembali: string | null;
}

export interface AuthPayload {
	token: string;
	anggota: Anggota;
}

export interface RegisterPayload extends Anggota {
	requiresVerification?: boolean;
}

export interface AuthSettingsPayload {
	emailAuthEnabled: boolean;
	emailConfigured: boolean;
	senderAddress: string;
}

interface ApiEnvelope<T> {
	success: boolean;
	message?: string;
	code?: string;
	data: T;
	errors?: FieldError[];
}

// Kelas error khusus untuk menampung status HTTP dan daftar error validasi dari server
export class ApiError extends Error {
	status: number;
	code?: string;
	errors: FieldError[];

	constructor(message: string, status: number, errors: FieldError[] = [], code?: string) {
		super(message);
		this.name = 'ApiError';
		this.status = status;
		this.code = code;
		this.errors = errors;
	}
}

// Pembungkus fetch dengan injeksi token JWT otomatis dan penanganan error terpusat
export async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
	const token = browser ? localStorage.getItem('token') : null;

	const headers = new Headers(options.headers);
	if (!headers.has('Content-Type') && options.body) {
		headers.set('Content-Type', 'application/json');
	}
	if (token) {
		headers.set('Authorization', `Bearer ${token}`);
	}

	let response: Response;
	try {
		response = await fetch(`${PUBLIC_API_URL}${path}`, {
			...options,
			headers
		});
	} catch {
		throw new ApiError('Server tidak dapat dihubungi. Pastikan API berjalan.', 0);
	}

	let isi: ApiEnvelope<T> | null = null;
	try {
		isi = (await response.json()) as ApiEnvelope<T>;
	} catch {
		isi = null;
	}

	if (!response.ok || !isi || isi.success === false) {
		// Bersihkan sesi lokal bila token kadaluarsa/tidak valid pada endpoint terproteksi
		if (response.status === 401 && !path.startsWith('/auth/login') && browser) {
			localStorage.removeItem('token');
			localStorage.removeItem('user');
		}
		const pesan = isi?.message ?? `Permintaan gagal (HTTP ${response.status}).`;
		throw new ApiError(pesan, response.status, isi?.errors ?? [], isi?.code);
	}

	return isi.data;
}

// --- Endpoint Healthcheck ---
export function cekHealthApi(): Promise<{ status: string; timestamp: string }> {
	return request<{ status: string; timestamp: string }>('/health');
}

// --- Endpoint Auth ---
export function loginApi(email: string, password: string): Promise<AuthPayload> {
	return request<AuthPayload>('/auth/login', {
		method: 'POST',
		body: JSON.stringify({ email, password })
	});
}

export function registerApi(
	nama: string,
	email: string,
	password: string
): Promise<RegisterPayload> {
	return request<RegisterPayload>('/auth/register', {
		method: 'POST',
		body: JSON.stringify({ nama, email, password })
	});
}

export function verifyEmailApi(email: string, code: string): Promise<AuthPayload> {
	return request<AuthPayload>('/auth/verify-email', {
		method: 'POST',
		body: JSON.stringify({ email, code })
	});
}

export function resendVerificationApi(email: string): Promise<null> {
	return request<null>('/auth/resend-verification', {
		method: 'POST',
		body: JSON.stringify({ email })
	});
}

export function requestLoginOtpApi(email: string): Promise<null> {
	return request<null>('/auth/login-otp/request', {
		method: 'POST',
		body: JSON.stringify({ email })
	});
}

export function verifyLoginOtpApi(email: string, code: string): Promise<AuthPayload> {
	return request<AuthPayload>('/auth/login-otp/verify', {
		method: 'POST',
		body: JSON.stringify({ email, code })
	});
}

export function forgotPasswordApi(email: string): Promise<null> {
	return request<null>('/auth/forgot-password', {
		method: 'POST',
		body: JSON.stringify({ email })
	});
}

export function resetPasswordApi(
	email: string,
	code: string,
	newPassword: string
): Promise<null> {
	return request<null>('/auth/reset-password', {
		method: 'POST',
		body: JSON.stringify({ email, code, newPassword })
	});
}

export function getAuthSettingsApi(): Promise<AuthSettingsPayload> {
	return request<AuthSettingsPayload>('/settings/auth');
}

export function updateAuthSettingsApi(emailAuthEnabled: boolean): Promise<AuthSettingsPayload> {
	return request<AuthSettingsPayload>('/settings/auth', {
		method: 'PATCH',
		body: JSON.stringify({ emailAuthEnabled })
	});
}

export function getMeApi(): Promise<Anggota> {
	return request<Anggota>('/auth/me');
}

// --- Endpoint Buku ---
export function getDaftarBukuApi(kataKunci = ''): Promise<Buku[]> {
	const query = kataKunci.trim() ? `?q=${encodeURIComponent(kataKunci.trim())}` : '';
	return request<Buku[]>(`/buku${query}`);
}

export function getDetailBukuApi(id: number): Promise<Buku> {
	return request<Buku>(`/buku/${id}`);
}

export function tambahBukuApi(data: Omit<Buku, 'id'>): Promise<Buku> {
	return request<Buku>('/buku', {
		method: 'POST',
		body: JSON.stringify(data)
	});
}

export function ubahBukuApi(id: number, data: Partial<Omit<Buku, 'id'>>): Promise<Buku> {
	return request<Buku>(`/buku/${id}`, {
		method: 'PUT',
		body: JSON.stringify(data)
	});
}

export function hapusBukuApi(id: number): Promise<null> {
	return request<null>(`/buku/${id}`, {
		method: 'DELETE'
	});
}

// --- Endpoint Anggota (Khusus Admin) ---
export function getDaftarAnggotaApi(): Promise<Anggota[]> {
	return request<Anggota[]>('/anggota');
}

export function getDetailAnggotaApi(id: number): Promise<Anggota> {
	return request<Anggota>(`/anggota/${id}`);
}

export function tambahAnggotaApi(data: {
	nama: string;
	email: string;
	password: string;
	role: 'admin' | 'anggota';
}): Promise<Anggota> {
	return request<Anggota>('/anggota', {
		method: 'POST',
		body: JSON.stringify(data)
	});
}

export function ubahAnggotaApi(
	id: number,
	data: {
		nama?: string;
		email?: string;
		password?: string;
		role?: 'admin' | 'anggota';
	}
): Promise<Anggota> {
	return request<Anggota>(`/anggota/${id}`, {
		method: 'PUT',
		body: JSON.stringify(data)
	});
}

export function hapusAnggotaApi(id: number): Promise<null> {
	return request<null>(`/anggota/${id}`, {
		method: 'DELETE'
	});
}

// --- Endpoint Peminjaman ---
export function getDaftarPeminjamanApi(): Promise<Peminjaman[]> {
	return request<Peminjaman[]>('/peminjaman');
}

export function getDetailPeminjamanApi(id: number): Promise<Peminjaman> {
	return request<Peminjaman>(`/peminjaman/${id}`);
}

export function buatPeminjamanApi(data: {
	anggotaId: number;
	bukuId: number;
	tanggalPinjam?: string;
	lokasiPinjam?: string | null;
}): Promise<Peminjaman> {
	return request<Peminjaman>('/peminjaman', {
		method: 'POST',
		body: JSON.stringify(data)
	});
}

export function kembalikanBukuApi(
	id: number,
	payload: {
		tanggalKembali?: string;
		lokasiKembali?: string | null;
		buktiKembali?: string | null;
	} = {}
): Promise<Peminjaman> {
	return request<Peminjaman>(`/peminjaman/${id}`, {
		method: 'PUT',
		body: JSON.stringify(payload)
	});
}
