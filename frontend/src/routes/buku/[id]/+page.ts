import { redirect } from '@sveltejs/kit';
import { browser } from '$app/env';
import { sudahLogin } from '#lib/auth.svelte.ts';

export const load = () => {
	if (browser && !sudahLogin()) {
		redirect(302, '/login');
	}
};
