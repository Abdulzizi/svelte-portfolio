import { test } from 'node:test';
import assert from 'node:assert/strict';

const order = [];
const inserts = [];
const executed = [];
let stored = 0;

globalThis.__testDb = {
	transaction: async (fn) =>
		fn({
			execute: async (q) => {
				executed.push(String(q.queryChunks?.[0]?.value ?? ''));
				order.push('lock');
			},
			select: () => ({
				from: () => ({
					where: async () => {
						order.push('count');
						return [{ n: stored }];
					}
				})
			}),
			insert: () => ({
				values: async (v) => {
					order.push('insert');
					stored++;
					inserts.push(v);
				}
			})
		}),
	delete: () => ({
		where: async () => {
			order.push('delete');
		}
	})
};

const { checkRateLimit, clientKey } = await import('../src/lib/server/rate-limit.ts');

test('advisory lock is taken before the count and the insert', async () => {
	order.length = 0;
	inserts.length = 0;
	executed.length = 0;
	stored = 0;

	assert.equal(await checkRateLimit('contact', 5, 60_000), true);
	assert.deepEqual(order, ['lock', 'lock', 'count', 'insert']);
	assert.match(executed[0], /lock_timeout/);
	assert.ok(executed.some((s) => /pg_advisory_xact_lock/.test(s)));
	assert.equal(inserts.at(-1).bucket, 'contact');
});

test('max calls pass and the next call is denied without inserting', async () => {
	order.length = 0;
	inserts.length = 0;
	stored = 0;

	const results = [];
	for (let i = 0; i < 4; i++) results.push(await checkRateLimit('contact', 3, 60_000));

	assert.deepEqual(results, [true, true, true, false]);
	assert.equal(stored, 3);
	assert.equal(inserts.length, 3);
	assert.deepEqual(order.slice(-2), ['lock', 'count']);
});

const key = (ip) => clientKey({ request: new Request('http://x', { headers: { 'x-forwarded-for': ip } }), getClientAddress: () => ip });

test('addresses in the same IPv6 /64 share a key', () => {
	assert.equal(key('2001:db8:1:2:aaaa::1'), key('2001:db8:1:2:bbbb:cccc:dddd:eeee'));
	assert.notEqual(key('2001:db8:1:2::1'), key('2001:db8:1:3::1'));
});

test('compressed IPv6 expands before slicing', () => {
	assert.equal(key('2001:db8::1'), key('2001:db8:0:0:0:0:0:1'));
	assert.equal(key('2001:db8::1'), '2001:db8:0:0');
	assert.equal(key('::1'), '0:0:0:0');
});

test('IPv4 is unchanged', () => {
	assert.equal(key('203.0.113.7'), '203.0.113.7');
});

test('IPv4-mapped IPv6 is keyed as IPv4', () => {
	assert.equal(key('::ffff:203.0.113.7'), '203.0.113.7');
});

test('x-vercel-forwarded-for overrides spoofed x-forwarded-for', () => {
	const k = clientKey({
		request: new Request('http://x', {
			headers: { 'x-vercel-forwarded-for': '198.51.100.2', 'x-forwarded-for': '10.0.0.1' }
		}),
		getClientAddress: () => '10.0.0.1'
	});
	assert.equal(k, '198.51.100.2');
});

test('x-real-ip overrides x-forwarded-for when x-vercel-forwarded-for is absent', () => {
	const k = clientKey({
		request: new Request('http://x', {
			headers: { 'x-real-ip': '198.51.100.9', 'x-forwarded-for': '10.0.0.1' }
		}),
		getClientAddress: () => '10.0.0.1'
	});
	assert.equal(k, '198.51.100.9');
});
