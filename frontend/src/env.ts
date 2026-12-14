import { defineEnvVars } from '@sveltejs/kit/env';

// Definisi environment variable publik untuk SvelteKit 3 ($app/env/public)
export const variables = defineEnvVars({
	PUBLIC_API_URL: {
		public: true,
		schema: (value) => value ?? 'http://localhost:3000/api'
	},
	PUBLIC_APK_URL: {
		public: true,
		schema: (value) => value ?? '/PerpusPAW_Tugas5.apk'
	}
});
