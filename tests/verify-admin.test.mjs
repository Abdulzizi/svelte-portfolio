import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hash } from '@node-rs/argon2';

globalThis.__testDb = {};
const { verifyAdmin } = await import('../src/lib/server/auth.ts');

process.env.ADMIN_EMAIL = 'Admin@Example.com';
process.env.ADMIN_PASSWORD_HASH = await hash('s3cret');

test('right credentials pass, email case and whitespace ignored', async () => {
	assert.equal(await verifyAdmin('admin@example.com', 's3cret'), true);
	assert.equal(await verifyAdmin(' ADMIN@example.com ', 's3cret'), true);
});

test('wrong email fails', async () => {
	assert.equal(await verifyAdmin('other@example.com', 's3cret'), false);
});

test('wrong password fails', async () => {
	assert.equal(await verifyAdmin('admin@example.com', 'nope'), false);
});

test('unset env fails', async () => {
	const { ADMIN_EMAIL, ADMIN_PASSWORD_HASH } = process.env;
	delete process.env.ADMIN_EMAIL;
	assert.equal(await verifyAdmin('admin@example.com', 's3cret'), false);
	process.env.ADMIN_EMAIL = ADMIN_EMAIL;
	delete process.env.ADMIN_PASSWORD_HASH;
	assert.equal(await verifyAdmin('admin@example.com', 's3cret'), false);
	process.env.ADMIN_PASSWORD_HASH = ADMIN_PASSWORD_HASH;
});
