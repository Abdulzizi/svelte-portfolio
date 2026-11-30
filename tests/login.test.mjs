import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hash } from '@node-rs/argon2';
import { PgDialect } from 'drizzle-orm/pg-core';

process.env.ADMIN_EMAIL = 'admin@example.com';
process.env.ADMIN_PASSWORD_HASH = await hash('s3cret');

const dialect = new PgDialect();
const buckets = new Map();
const sessionsInserted = [];
let totpRows = [];
let totpThrows = false;

globalThis.__testDb = {
	transaction: async (fn) =>
		fn({
			execute: async () => {},
			select: () => ({
				from: () => ({
					where: async (cond) => {
						const bucket = dialect.sqlToQuery(cond).params[0];
						return [{ n: buckets.get(bucket) ?? 0 }];
					}
				})
			}),
			insert: () => ({
				values: async (v) => {
					buckets.set(v.bucket, (buckets.get(v.bucket) ?? 0) + 1);
				}
			})
		}),
	select: () => ({
		from: () => ({
			where: async () => {
				if (totpThrows) throw new Error('db down');
				return totpRows;
			}
		})
	}),
	delete: () => ({ where: async () => {} }),
	insert: () => ({
		values: async (v) => {
			sessionsInserted.push(v);
		}
	})
};

const { actions } = await import('../src/routes/admin/login/+page.server.ts');

function resetState() {
	buckets.clear();
	sessionsInserted.length = 0;
	totpRows = [];
	totpThrows = false;
}

function submit({ email = 'admin@example.com', password = 's3cret', ip = '203.0.113.10' } = {}) {
	const form = new FormData();
	form.set('email', email);
	form.set('password', password);
	const cookieSets = [];
	const event = {
		request: { formData: async () => form, headers: new Headers({ 'x-vercel-forwarded-for': ip }) },
		cookies: { set: (...args) => cookieSets.push(args) },
		locals: {},
		getClientAddress: () => ip
	};
	return { cookieSets, event, result: actions.default(event) };
}

test('per-IP 5/15m cap returns 429 and does not increment login:global', async () => {
	resetState();
	for (let i = 0; i < 5; i++) {
		const res = await submit({ password: 'wrong' }).result;
		assert.equal(res.status, 400);
	}
	assert.equal(buckets.get('login:global'), 5);

	const blocked = await submit({ password: 'wrong' }).result;
	assert.equal(blocked.status, 429);
	assert.equal(buckets.get('login:global'), 5);
});

test('global 25/15m cap returns 429 even from fresh IPs', async () => {
	resetState();
	for (let i = 0; i < 25; i++) {
		const res = await submit({ password: 'wrong', ip: `198.51.100.${i + 1}` }).result;
		assert.equal(res.status, 400);
	}
	const blocked = await submit({ password: 'wrong', ip: '198.51.100.200' }).result;
	assert.equal(blocked.status, 429);
});

test('wrong credentials return 400 Invalid credentials', async () => {
	resetState();
	const res = await submit({ password: 'nope' }).result;
	assert.equal(res.status, 400);
	assert.equal(res.data.error, 'Invalid credentials');
});

test('getTotp DB throw logs and returns 500 Sign in unavailable', async () => {
	resetState();
	totpThrows = true;
	const origError = console.error;
	const logged = [];
	console.error = (...args) => logged.push(args);
	try {
		const res = await submit().result;
		assert.equal(res.status, 500);
		assert.equal(res.data.error, 'Sign in unavailable, try again later');
		assert.equal(logged.length, 1);
	} finally {
		console.error = origError;
	}
});

test('valid credentials with 2FA off create session, set cookie, and redirect to /admin', async () => {
	resetState();
	const { cookieSets, event, result } = submit();
	await assert.rejects(result, { status: 303, location: '/admin' });
	assert.equal(sessionsInserted.length, 1);
	assert.equal(cookieSets.length, 1);
	assert.equal(event.locals.admin, true);
});
