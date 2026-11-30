import { test } from 'node:test';
import assert from 'node:assert/strict';
import { handle } from '../src/hooks.server.ts';

const DAY = 86_400_000;
let selectImpl = async () => [];
globalThis.__testDb = {
	select: () => ({ from: () => ({ where: () => ({ limit: () => selectImpl() }) }) }),
	update: () => ({ set: () => ({ where: async () => [] }) }),
	delete: () => ({ where: async () => [] })
};

const run = (path, id = path, cookie) => {
	const event = {
		url: new URL('http://localhost' + path),
		route: { id },
		cookies: { get: () => cookie, set() {} },
		locals: {}
	};
	return { event, result: handle({ event, resolve: async () => new Response('ok') }) };
};

for (const path of ['/admin/posts', '/admin/upload']) {
	test(`${path} redirects to login without session`, async () => {
		await assert.rejects(run(path).result, { status: 303, location: '/admin/login' });
	});
}

test('percent-encoded admin path redirects to login', async () => {
	await assert.rejects(run('/%61dmin/upload', '/admin/upload').result, {
		status: 303,
		location: '/admin/login'
	});
});

test('/admin/login passes through as non-admin', async () => {
	const { event, result } = run('/admin/login');
	assert.equal(await (await result).text(), 'ok');
	assert.equal(event.locals.admin, false);
});

test('/blog passes through', async () => {
	assert.equal(await (await run('/blog').result).text(), 'ok');
});

test('valid session sets admin and /admin passes through', async () => {
	selectImpl = async () => [{ id: 'h', expiresAt: new Date(Date.now() + 6 * DAY) }];
	const { event, result } = run('/admin/posts', '/admin/posts', 'raw');
	assert.equal(await (await result).text(), 'ok');
	assert.equal(event.locals.admin, true);
});

test('validateSession throwing is treated as logged out', async () => {
	selectImpl = async () => {
		throw new Error('db down');
	};
	await assert.rejects(run('/admin/posts', '/admin/posts', 'raw').result, { status: 303, location: '/admin/login' });
	const { event, result } = run('/blog', '/blog', 'raw');
	assert.equal(await (await result).text(), 'ok');
	assert.equal(event.locals.admin, false);
});
