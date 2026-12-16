import { redirect } from '@sveltejs/kit';
import { countUnread } from '$lib/server/messages';
import type { LayoutServerLoad } from './$types';

export const prerender = false;

export const load: LayoutServerLoad = async ({ locals, url }) => {
	if (!locals.admin && url.pathname !== '/admin/login') {
		throw redirect(303, '/admin/login');
	}
	let unreadCount = 0;
	if (locals.admin) {
		try {
			unreadCount = await countUnread();
		} catch {
			unreadCount = 0;
		}
	}
	return { admin: locals.admin, unreadCount };
};
