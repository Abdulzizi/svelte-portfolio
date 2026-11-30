import { redirect, type Handle } from '@sveltejs/kit';
import { SESSION_COOKIE, setSessionCookie, validateSession } from '$lib/server/auth';

export const handle: Handle = async ({ event, resolve }) => {
	const id = event.cookies.get(SESSION_COOKIE);
	// One DB lookup, only when a cookie is present.
	let session: Awaited<ReturnType<typeof validateSession>> = null;
	try {
		session = id ? await validateSession(id) : null;
	} catch (e) {
		console.error('session: validate failed', e instanceof Error ? e.message : 'unknown');
	}
	if (session?.renewed && event.route.id?.startsWith('/admin')) setSessionCookie(event.cookies, session.id, session.expiresAt);
	event.locals.admin = session !== null;
	event.locals.sessionId = session?.id ?? null;

	const route = event.route.id ?? '';
	if (route.startsWith('/admin') && route !== '/admin/login' && !event.locals.admin) {
		throw redirect(303, '/admin/login');
	}

	const response = await resolve(event);
	response.headers.set('X-Frame-Options', 'DENY');
	response.headers.set('X-Content-Type-Options', 'nosniff');
	response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
	response.headers.set('Content-Security-Policy', "frame-ancestors 'none'");
	response.headers.set('Strict-Transport-Security', 'max-age=63072000; includeSubDomains');
	return response;
};
