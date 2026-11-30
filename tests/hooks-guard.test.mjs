import { test } from 'node:test';
import assert from 'node:assert/strict';
import { handle } from '../src/hooks.server.ts';

const DAY = 86_400_000;
let selectCalls = 0;
let selectImpl = async () => [];
globalThis.__testDb = {
	select: () => ({
		from: () => ({
			where: () => ({
				limit: () => {
					selectCalls++;
					return selectImpl();
				}
			})
		})
	}),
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

test('/admin/login passes through as non-admin with no-store and noindex headers', async () => {
	const { event, result } = run('/admin/login');
	const res = await result;
	assert.equal(await res.text(), 'ok');
	assert.equal(event.locals.admin, false);
	assert.equal(res.headers.get('cache-control'), 'private, no-store');
	assert.equal(res.headers.get('x-robots-tag'), 'noindex, nofollow');
});

test('/blog passes through without hitting session DB or setting x-robots-tag', async () => {
	selectCalls = 0;
	const { event, result } = run('/blog', '/blog', 'raw');
	const res = await result;
	assert.equal(await res.text(), 'ok');
	assert.equal(event.locals.admin, false);
	assert.equal(selectCalls, 0);
	assert.equal(res.headers.get('x-robots-tag'), null);
});

test('/admin-other is not treated as an admin route', async () => {
	selectCalls = 0;
	const { event, result } = run('/admin-other', '/admin-other', 'raw');
	const res = await result;
	assert.equal(await res.text(), 'ok');
	assert.equal(event.locals.admin, false);
	assert.equal(selectCalls, 0);
	assert.equal(res.headers.get('x-robots-tag'), null);
});

test('valid session sets admin and /admin passes through with no-store and noindex headers', async () => {
	selectImpl = async () => [{ id: 'h', expiresAt: new Date(Date.now() + 6 * DAY) }];
	const { event, result } = run('/admin/posts', '/admin/posts', 'raw');
	const res = await result;
	assert.equal(await res.text(), 'ok');
	assert.equal(event.locals.admin, true);
	assert.equal(res.headers.get('cache-control'), 'private, no-store');
	assert.equal(res.headers.get('x-robots-tag'), 'noindex, nofollow');
});

test('/blog/[slug] validates session cookie and sets locals.admin', async () => {
	selectCalls = 0;
	selectImpl = async () => [{ id: 'h', expiresAt: new Date(Date.now() + 6 * DAY) }];
	const { event, result } = run('/blog/hello', '/blog/[slug]', 'raw');
	const res = await result;
	assert.equal(await res.text(), 'ok');
	assert.equal(selectCalls, 1);
	assert.equal(event.locals.admin, true);
});

test('validateSession throwing is treated as logged out', async () => {
	selectImpl = async () => {
		throw new Error('db down');
	};
	await assert.rejects(run('/admin/posts', '/admin/posts', 'raw').result, { status: 303, location: '/admin/login' });
	const { event, result } = run('/blog/hello', '/blog/[slug]', 'raw');
	assert.equal(await (await result).text(), 'ok');
	assert.equal(event.locals.admin, false);
});
