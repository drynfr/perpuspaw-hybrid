// Fungsi validasi sisi klien sebelum permintaan dikirim ke server

const POLA_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validasiLogin(email: string, password: string): string[] {
	const galat: string[] = [];

	if (!email.trim() || !POLA_EMAIL.test(email.trim())) {
		galat.push('Format email tidak valid.');
	}
	if (!password) {
		galat.push('Password wajib diisi.');
	}

	return galat;
}

export function validasiRegister(nama: string, email: string, password: string): string[] {
	const galat: string[] = [];

	if (nama.trim().length < 2) {
		galat.push('Nama minimal 2 karakter.');
	}
	if (!email.trim() || !POLA_EMAIL.test(email.trim())) {
		galat.push('Format email tidak valid.');
	}
	if (password.length < 8) {
		galat.push('Password minimal 8 karakter.');
	}

	return galat;
}

export function validasiBuku(
	judul: string,
	penulis: string,
	isbn: string,
	stok: number | string
): string[] {
	const galat: string[] = [];

	if (!judul.trim()) {
		galat.push('Judul buku wajib diisi.');
	}
	if (!penulis.trim()) {
		galat.push('Nama penulis wajib diisi.');
	}
	if (isbn.trim().length < 5) {
		galat.push('ISBN minimal 5 karakter.');
	}

	const angkaStok = Number(stok);
	if (stok === '' || !Number.isInteger(angkaStok) || angkaStok < 0) {
		galat.push('Stok harus berupa bilangan bulat minimal 0.');
	}

	return galat;
}

export function validasiAnggota(
	nama: string,
	email: string,
	password: string,
	wajibPassword: boolean
): string[] {
	const galat: string[] = [];

	if (nama.trim().length < 2) {
		galat.push('Nama minimal 2 karakter.');
	}
	if (!email.trim() || !POLA_EMAIL.test(email.trim())) {
		galat.push('Format email tidak valid.');
	}
	if (wajibPassword && password.length < 8) {
		galat.push('Password minimal 8 karakter.');
	} else if (!wajibPassword && password.length > 0 && password.length < 8) {
		galat.push('Password baru minimal 8 karakter jika diisi.');
	}

	return galat;
}

export function validasiPeminjaman(anggotaId: number | '', bukuId: number | ''): string[] {
	const galat: string[] = [];

	if (!anggotaId) {
		galat.push('Pilih anggota terlebih dahulu.');
	}
	if (!bukuId) {
		galat.push('Pilih buku yang akan dipinjam.');
	}

	return galat;
}
