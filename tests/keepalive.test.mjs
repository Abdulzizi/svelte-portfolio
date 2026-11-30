import { test } from 'node:test';
import assert from 'node:assert/strict';
import { db } from '../src/lib/server/db/index.ts';
import { PgDialect } from 'drizzle-orm/pg-core';
import { messages, rateLimits } from '../src/lib/server/db/schema.ts';
import { GET } from '../src/routes/api/keepalive/+server.ts';

process.env.CRON_SECRET = 'test-secret';

const deletes = [];
db.execute = async () => [];
db.delete = (table) => ({ where: async (cond) => deletes.push({ table, cond }) });

const sqlText = (c) => new PgDialect().sqlToQuery(c).sql;

const call = (headers) => GET({ request: new Request('http://x/api/keepalive', { headers }) });

test('keepalive rejects a missing Authorization header', async () => {
	assert.equal((await call({})).status, 401);
});

test('keepalive rejects a wrong secret', async () => {
	assert.equal((await call({ authorization: 'Bearer nope' })).status, 401);
});

test('keepalive accepts the right secret', async () => {
	const res = await call({ authorization: 'Bearer test-secret' });
	assert.equal(res.status, 200);
	assert.deepEqual(await res.json(), { ok: true });
	assert.deepEqual(
		deletes.map((d) => d.table),
		[messages, rateLimits]
	);
	assert.ok(sqlText(deletes[0].cond).includes('30 days'));
	assert.ok(sqlText(deletes[1].cond).includes('1 day'));
});
