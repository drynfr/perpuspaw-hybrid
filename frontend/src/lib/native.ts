import { browser } from '$app/env';
import { Capacitor } from '@capacitor/core';
import { Geolocation } from '@capacitor/geolocation';
import { Camera, CameraDirection, CameraResultType, CameraSource } from '@capacitor/camera';

// Cek apakah aplikasi berjalan sebagai aplikasi native Android/iOS Capacitor
export function adalahPlatformNative(): boolean {
	return browser && Capacitor.isNativePlatform();
}

export function dapatkanNamaPlatform(): string {
	return browser ? Capacitor.getPlatform() : 'web';
}

// Buat URL Google Maps dari string koordinat "lat, lng"
export function buatTautanGoogleMaps(koordinat: string): string {
	const bersih = koordinat.replace(/\s+/g, '');
	return `https://www.google.com/maps?q=${encodeURIComponent(bersih)}`;
}

// Hitung perkiraan ukuran payload gambar Data URL dalam satuan KB
export function estimasiUkuranKb(dataUrl: string): number {
	const idx = dataUrl.indexOf(',');
	if (idx === -1) return 0;
	const panjangBase64 = dataUrl.length - (idx + 1);
	return Math.max(1, Math.round((panjangBase64 * 3) / 4 / 1024));
}

// Fitur Native 1: Ambil koordinat GPS perangkat (Native Capacitor dengan fallback Web Geolocation API)
export async function ambilKoordinatGps(): Promise<string> {
	if (!browser) {
		throw new Error('Fitur lokasi hanya dapat dijalankan pada perangkat pengguna.');
	}

	if (Capacitor.isNativePlatform()) {
		try {
			let izin = await Geolocation.checkPermissions();
			if (izin.location !== 'granted' && izin.coarseLocation !== 'granted') {
				izin = await Geolocation.requestPermissions();
			}
			if (izin.location !== 'granted' && izin.coarseLocation !== 'granted') {
				throw new Error(
					'Izin akses lokasi ditolak. Silakan aktifkan izin lokasi aplikasi di Pengaturan Android.'
				);
			}

			const posisi = await Geolocation.getCurrentPosition({
				enableHighAccuracy: true,
				timeout: 10000,
				maximumAge: 0
			});

			return `${posisi.coords.latitude.toFixed(6)}, ${posisi.coords.longitude.toFixed(6)}`;
		} catch (err) {
			const pesan = err instanceof Error ? err.message : String(err);
			const lower = pesan.toLowerCase();
			if (lower.includes('denied') || lower.includes('izin')) {
				throw new Error(
					'Izin akses lokasi ditolak. Aktifkan izin lokasi aplikasi di Pengaturan Android.'
				);
			}
			if (lower.includes('disabled') || lower.includes('location services')) {
				throw new Error('Layanan GPS perangkat sedang nonaktif. Harap nyalakan GPS terlebih dahulu.');
			}
			if (lower.includes('timeout')) {
				throw new Error('Waktu pencarian sinyal GPS habis. Coba ulangi di area terbuka.');
			}
			throw new Error(pesan || 'Gagal mengambil koordinat lokasi perangkat.');
		}
	}

	// Fallback Web Browser (navigator.geolocation)
	if (!('geolocation' in navigator)) {
		throw new Error('Browser ini tidak mendukung fitur Geolokasi.');
	}

	return new Promise<string>((resolve, reject) => {
		navigator.geolocation.getCurrentPosition(
			(posisi) => {
				resolve(`${posisi.coords.latitude.toFixed(6)}, ${posisi.coords.longitude.toFixed(6)}`);
			},
			(galat) => {
				if (galat.code === galat.PERMISSION_DENIED) {
					reject(
						new Error(
							'Izin lokasi ditolak di browser. Izinkan akses lokasi pada ikon kunci bilah alamat.'
						)
					);
				} else if (galat.code === galat.POSITION_UNAVAILABLE) {
					reject(new Error('Informasi lokasi tidak tersedia. Pastikan layanan lokasi perangkat aktif.'));
				} else if (galat.code === galat.TIMEOUT) {
					reject(new Error('Waktu pengambilan lokasi habis (timeout). Silakan coba lagi.'));
				} else {
					reject(new Error('Gagal mengambil koordinat lokasi dari browser.'));
				}
			},
			{
				enableHighAccuracy: true,
				timeout: 10000,
				maximumAge: 0
			}
		);
	});
}

// Kompresi gambar sisi klien memakai HTML5 Canvas (lebar maks 800px, JPEG quality 0.6 -> rata-rata < 250 KB)
export function kompresGambarDataUrl(
	sumberDataUrl: string,
	maksLebar = 800,
	kualitas = 0.6
): Promise<string> {
	return new Promise<string>((resolve, reject) => {
		const img = new Image();
		img.onload = () => {
			let lebar = img.naturalWidth || img.width;
			let tinggi = img.naturalHeight || img.height;

			if (lebar <= 0 || tinggi <= 0) {
				reject(new Error('Dimensi gambar tidak valid.'));
				return;
			}

			if (lebar > maksLebar) {
				tinggi = Math.round((tinggi * maksLebar) / lebar);
				lebar = maksLebar;
			}

			const canvas = document.createElement('canvas');
			canvas.width = lebar;
			canvas.height = tinggi;

			const ctx = canvas.getContext('2d');
			if (!ctx) {
				reject(new Error('Gagal menginisialisasi konteks kompresi gambar.'));
				return;
			}

			// Latar putih untuk menjaga transparansi bila input berupa PNG/WebP
			ctx.fillStyle = '#ffffff';
			ctx.fillRect(0, 0, lebar, tinggi);
			ctx.drawImage(img, 0, 0, lebar, tinggi);

			let hasil = canvas.toDataURL('image/jpeg', kualitas);
			// Pengaman tambahan apabila gambar sangat detail agar tetap jauh di bawah batas 1.800.000 karakter backend
			if (hasil.length > 1_400_000) {
				hasil = canvas.toDataURL('image/jpeg', 0.45);
			}
			resolve(hasil);
		};
		img.onerror = () => {
			reject(new Error('Gagal memuat berkas gambar untuk dikompresi.'));
		};
		img.src = sumberDataUrl;
	});
}

// Kompres berkas File dari <input type="file"> menjadi Data URL JPEG ringan
export function kompresFileGambar(file: File): Promise<string> {
	if (!file.type.startsWith('image/')) {
		return Promise.reject(new Error('Berkas yang dipilih harus berupa gambar (JPEG/PNG/WebP).'));
	}

	return new Promise<string>((resolve, reject) => {
		const pembaca = new FileReader();
		pembaca.onload = async () => {
			try {
				if (typeof pembaca.result !== 'string') {
					throw new Error('Gagal membaca berkas gambar.');
				}
				const terkompresi = await kompresGambarDataUrl(pembaca.result, 800, 0.6);
				resolve(terkompresi);
			} catch (err) {
				reject(err instanceof Error ? err : new Error('Gagal mengompresi foto.'));
			}
		};
		pembaca.onerror = () => reject(new Error('Gagal membaca berkas gambar dari perangkat.'));
		pembaca.readAsDataURL(file);
	});
}

// Fitur Native 2: Ambil foto bukti pengembalian buku di rak menggunakan Kamera Belakang
export async function ambilFotoBuktiRak(): Promise<string> {
	if (!browser) {
		throw new Error('Fitur kamera hanya dapat dijalankan pada perangkat pengguna.');
	}

	if (Capacitor.isNativePlatform()) {
		try {
			let izin = await Camera.checkPermissions();
			if (izin.camera !== 'granted' && izin.camera !== 'limited') {
				izin = await Camera.requestPermissions({ permissions: ['camera'] });
			}
			if (izin.camera === 'denied') {
				throw new Error(
					'Izin akses kamera ditolak. Silakan aktifkan izin kamera di Pengaturan Android.'
				);
			}

			const foto = await Camera.getPhoto({
				quality: 60,
				width: 800,
				resultType: CameraResultType.DataUrl,
				source: CameraSource.Camera,
				direction: CameraDirection.Rear,
				correctOrientation: true
			});

			if (!foto.dataUrl) {
				throw new Error('Kamera tidak mengembalikan data foto.');
			}

			return await kompresGambarDataUrl(foto.dataUrl, 800, 0.6);
		} catch (err) {
			const pesan = err instanceof Error ? err.message : String(err);
			const lower = pesan.toLowerCase();
			if (lower.includes('cancel')) {
				throw new Error('Batal mengambil foto dari kamera.');
			}
			if (lower.includes('denied') || lower.includes('izin')) {
				throw new Error(
					'Izin akses kamera ditolak. Aktifkan izin kamera aplikasi di Pengaturan Android.'
				);
			}
			throw new Error(pesan || 'Gagal mengambil foto dari kamera belakang.');
		}
	}

	// Fallback Web Browser: buka kamera belakang HP (capture="environment") atau pemilih berkas gambar
	return new Promise<string>((resolve, reject) => {
		const input = document.createElement('input');
		input.type = 'file';
		input.accept = 'image/*';
		input.setAttribute('capture', 'environment');
		input.style.display = 'none';
		document.body.appendChild(input);

		const bersihkan = () => {
			if (input.parentNode) {
				input.parentNode.removeChild(input);
			}
		};

		input.addEventListener('change', async () => {
			const file = input.files?.[0];
			bersihkan();
			if (!file) {
				reject(new Error('Batal memilih foto bukti.'));
				return;
			}
			try {
				const hasil = await kompresFileGambar(file);
				resolve(hasil);
			} catch (err) {
				reject(err instanceof Error ? err : new Error('Gagal memproses foto bukti.'));
			}
		});

		input.addEventListener('cancel', () => {
			bersihkan();
			reject(new Error('Batal memilih foto bukti.'));
		});

		input.click();
	});
}
