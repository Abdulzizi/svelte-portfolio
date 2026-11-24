import { test } from 'node:test';
import assert from 'node:assert/strict';
import { db } from '../src/lib/server/db/index.ts';
import { GET } from '../src/routes/api/keepalive/+server.ts';

process.env.CRON_SECRET = 'test-secret';

db.execute = async () => [];
db.delete = () => ({ where: async () => [] });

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
});
