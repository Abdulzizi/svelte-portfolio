import { env } from '$env/dynamic/private';
import { fail, redirect } from '@sveltejs/kit';
import { destroyOtherSessions, verifyAdmin } from '$lib/server/auth';
import { checkRateLimit, clientKey } from '$lib/server/rate-limit';
import {
	acceptedStep,
	disableTotp,
	enableTotp,
	encryptionConfigured,
	generateSecret,
	getTotp,
	qrDataUrl,
	recordUsedStep,
	regenerateRecoveryCodes,
	verifySecondFactor
} from '$lib/server/totp';
import type { Actions, PageServerLoad } from './$types';

export const prerender = false;

const BASE32_RE = /^[A-Z2-7]{16,64}$/;

export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.admin) throw redirect(303, '/admin/login');
	const { enabled, error } = await getTotp();
	return { enabled, secretError: error, encryptionConfigured: encryptionConfigured() };
};

async function guarded(event: Parameters<Actions[string]>[0]) {
	if (!event.locals.admin) throw redirect(303, '/admin/login');
	const form = await event.request.formData();
	if (!(await checkRateLimit(`totp:${clientKey(event)}`, 5, 15 * 60_000))) {
		return { res: fail(429, { error: 'Too many attempts, try again later' }) };
	}
	const code = String(form.get('code') ?? '').trim();
	const { secret, error, lastStep } = await getTotp();
	if (error) return { res: fail(500, { error: 'Stored 2FA secret cannot be decrypted. Check TOTP_ENCRYPTION_KEY.' }) };
	if (!secret || !(await verifySecondFactor(secret, code, lastStep))) {
		return { res: fail(400, { error: 'Invalid code' }) };
	}
	return { res: null };
}

async function passwordOk(password: string) {
	return verifyAdmin(env.ADMIN_EMAIL ?? '', password);
}

export const actions: Actions = {
	start: async (event) => {
		if (!event.locals.admin) throw redirect(303, '/admin/login');
		const form = await event.request.formData();
		if (!(await checkRateLimit(`totp:${clientKey(event)}`, 5, 15 * 60_000))) {
			return fail(429, { error: 'Too many attempts, try again later' });
		}
		if (!(await passwordOk(String(form.get('password') ?? '')))) {
			return fail(400, { error: 'Incorrect password' });
		}
		const secret = generateSecret();
		return { setup: { secret, qr: await qrDataUrl(secret) } };
	},
	enable: async (event) => {
		if (!event.locals.admin) throw redirect(303, '/admin/login');
		const form = await event.request.formData();
		const secret = String(form.get('secret') ?? '');
		const code = String(form.get('code') ?? '').trim();
		const currentCode = String(form.get('currentCode') ?? '').trim();
		if (!(await checkRateLimit(`totp:${clientKey(event)}`, 5, 15 * 60_000))) {
			return fail(429, { error: 'Too many attempts, try again later' });
		}
		if (!BASE32_RE.test(secret)) {
			return fail(400, { error: 'Invalid setup state. Start again.' });
		}
		if (!(await passwordOk(String(form.get('password') ?? '')))) {
			return fail(400, { error: 'Incorrect password', setup: { secret, qr: await qrDataUrl(secret) } });
		}
		const current = await getTotp();
		if (current.error) {
			return fail(500, { error: 'Stored 2FA secret cannot be decrypted. Check TOTP_ENCRYPTION_KEY.' });
		}
		const newStep = acceptedStep(secret, code);
		if (newStep === null) {
			return fail(400, { error: 'Invalid code', setup: { secret, qr: await qrDataUrl(secret) } });
		}
		if (current.enabled) {
			const step = current.secret ? acceptedStep(current.secret, currentCode) : null;
			const fresh =
				step !== null &&
				(current.lastStep === null || step > current.lastStep) &&
				(await recordUsedStep(step));
			if (!fresh) {
				return fail(400, {
					error: 'Invalid current code',
					setup: { secret, qr: await qrDataUrl(secret) }
				});
			}
		}
		const step = current.enabled ? Math.max(newStep, current.lastStep ?? newStep) : newStep;
		const codes = await enableTotp(secret, step);
		if (event.locals.sessionId) await destroyOtherSessions(event.locals.sessionId);
		return { done: 'Two-factor authentication enabled.', codes };
	},
	disable: async (event) => {
		const { res } = await guarded(event);
		if (res) return res;
		await disableTotp();
		if (event.locals.sessionId) await destroyOtherSessions(event.locals.sessionId);
		return { done: 'Two-factor authentication disabled.' };
	},
	regenerate: async (event) => {
		const { res } = await guarded(event);
		if (res) return res;
		const codes = await regenerateRecoveryCodes();
		if (event.locals.sessionId) await destroyOtherSessions(event.locals.sessionId);
		return { done: 'New recovery codes generated. Old codes no longer work.', codes };
	},
	revokeSessions: async ({ locals }) => {
		if (!locals.admin) throw redirect(303, '/admin/login');
		if (locals.sessionId) await destroyOtherSessions(locals.sessionId);
		return { done: 'Signed out all other devices.' };
	}
};
