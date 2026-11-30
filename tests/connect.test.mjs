import { test } from 'node:test';
import assert from 'node:assert/strict';

process.env.RESEND_API_KEY = 'rk';

let count = 0;
let limiterThrows = false;
const inserts = [];
globalThis.__testDb = {
	select: () => ({ from: () => ({ where: async () => [] }) }),
	insert: () => ({
		values: (v) => {
			inserts.push(v);
			return { returning: async () => [v] };
		}
	}),
	transaction: async (fn) => {
		if (limiterThrows) throw new Error('db down');
		return fn({
			execute: async () => {},
			select: () => ({ from: () => ({ where: async () => [{ n: count }] }) }),
			insert: () => ({ values: async () => {} })
		});
	}
};

const { actions } = await import('../src/routes/connect/+page.server.ts');

const good = { name: 'Ada', email: 'ada@example.com', message: 'Hello, I would like to talk.' };
const run = (fields) => {
	const sent = [];
	const body = new FormData();
	for (const [k, v] of Object.entries(fields)) body.set(k, v);
	const event = {
		request: { formData: async () => body, headers: new Headers() },
		getClientAddress: () => '1.2.3.4',
		fetch: async (...a) => (sent.push(a), new Response('{}', { status: 200 }))
	};
	return { sent, result: actions.default(event) };
};

test('honeypot returns fake success and sends nothing', async () => {
	inserts.length = 0;
	const { sent, result } = run({ ...good, website: 'spam.com' });
	assert.deepEqual(await result, { success: true });
	assert.equal(sent.length, 0);
	assert.equal(inserts.length, 0);
});

test('rate-limited request gets 429 and sends nothing', async () => {
	count = 5;
	const { sent, result } = run(good);
	assert.equal((await result).status, 429);
	assert.equal(sent.length, 0);
});

test('limiter db error fails open and still sends', async () => {
	count = 0;
	limiterThrows = true;
	const { sent, result } = run(good);
	assert.deepEqual(await result, { success: true });
	assert.equal(sent.length, 1);
	limiterThrows = false;
});
