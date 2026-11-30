import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { PgDialect } from 'drizzle-orm/pg-core';

const DAY = 86_400_000;
let row;
const calls = [];
const wheres = [];
const chain = (kind) => ({
	from: () => chain(kind),
	where: (c) => (wheres.push(c), chain(kind)),
	set: (v) => (calls.push(['set', v]), chain(kind)),
	limit: async () => (row ? [row] : []),
	then: (res, rej) => {
		calls.push([kind]);
		return Promise.resolve().then(res, rej);
	}
});
globalThis.__testDb = {
	select: () => chain('select'),
	delete: () => chain('delete'),
	update: () => chain('update')
};

const { validateSession, setSessionCookie, destroyOtherSessions } = await import('../src/lib/server/auth.ts');
const reset = (expiresAt) => {
	calls.length = 0;
	wheres.length = 0;
	row = expiresAt && { id: 's1', expiresAt };
};

test('unknown id returns null', async () => {
	reset();
	assert.equal(await validateSession('x'), null);
});

test('expired session returns null and deletes row', async () => {
	reset(new Date(Date.now() - 1000));
	assert.equal(await validateSession('s1'), null);
	assert.ok(calls.some(([k]) => k === 'delete'));
});

test('session with under half TTL left is renewed', async () => {
	reset(new Date(Date.now() + DAY));
	const s = await validateSession('s1');
	assert.equal(s.renewed, true);
	assert.ok(Math.abs(s.expiresAt.getTime() - (Date.now() + 7 * DAY)) < 5000);
	assert.ok(calls.some(([k]) => k === 'update'));
	assert.equal(calls.find(([k]) => k === 'set')[1].expiresAt, s.expiresAt);
});

test('fresh session is not renewed', async () => {
	reset(new Date(Date.now() + 6 * DAY));
	const s = await validateSession('s1');
	assert.equal(s.renewed, false);
	assert.ok(!calls.some(([k]) => k === 'update'));
});

test('lookup and renewal target the sha256 hash, not the raw id', async () => {
	reset(new Date(Date.now() + DAY));
	await validateSession('s1');
	const hash = createHash('sha256').update('s1').digest('hex');
	assert.equal(wheres.length, 2);
	for (const w of wheres) {
		const { params } = new PgDialect().sqlToQuery(w);
		assert.deepEqual(params, [hash]);
	}
});

test('cookie keeps the raw id and is httpOnly, secure, lax', () => {
	let set;
	const expires = new Date();
	setSessionCookie({ set: (...a) => (set = a) }, 'raw', expires);
	assert.equal(set[1], 'raw');
	assert.equal(set[2].httpOnly, true);
	assert.equal(set[2].secure, true);
	assert.equal(set[2].sameSite, 'lax');
	assert.equal(set[2].expires, expires);
});

test('destroyOtherSessions deletes all sessions except the given sha256 hash', async () => {
	reset();
	await destroyOtherSessions('s1');
	assert.ok(calls.some(([k]) => k === 'delete'));
	assert.equal(wheres.length, 1);
	const { sql, params } = new PgDialect().sqlToQuery(wheres[0]);
	assert.match(sql, /!=|<>/);
	assert.deepEqual(params, [createHash('sha256').update('s1').digest('hex')]);
});
