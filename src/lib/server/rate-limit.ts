import type { RequestEvent } from '@sveltejs/kit';
import { and, count, eq, gte, sql } from 'drizzle-orm';
import { db } from './db';
import { rateLimits } from './db/schema';

function subnetKey(addr: string): string {
	const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(addr);
	if (mapped) return mapped[1];
	if (!addr.includes(':')) return addr;
	const [head, tail] = addr.split('::');
	const front = head ? head.split(':') : [];
	const back = tail ? tail.split(':') : [];
	const groups = tail === undefined ? front : [...front, ...Array(Math.max(0, 8 - front.length - back.length)).fill('0'), ...back];
	return groups.slice(0, 4).map((g) => g.toLowerCase().replace(/^0+(?=.)/, '')).join(':');
}

export function clientKey(event: Pick<RequestEvent, 'getClientAddress' | 'request'>): string {
	const h = event.request.headers;
	const ip =
		h.get('x-vercel-forwarded-for')?.split(',')[0]?.trim() ||
		h.get('x-real-ip')?.trim() ||
		h.get('x-forwarded-for')?.split(',')[0]?.trim();
	if (ip) return subnetKey(ip);
	try {
		return subnetKey(event.getClientAddress());
	} catch {
		return 'unknown';
	}
}

export async function checkRateLimit(bucket: string, max: number, windowMs: number, failOpen = false): Promise<boolean> {
	try {
		return await db.transaction(async (tx) => {
			await tx.execute(sql`set local lock_timeout = '2s'`);
			await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${bucket}), hashtext(${bucket} || ':2'))`);
			const since = new Date(Date.now() - windowMs);
			const [row] = await tx
				.select({ n: count() })
				.from(rateLimits)
				.where(and(eq(rateLimits.bucket, bucket), gte(rateLimits.createdAt, since)));
			if ((row?.n ?? 0) >= max) return false;
			await tx.insert(rateLimits).values({ bucket });
			return true;
		});
	} catch (e) {
		console.error('rate-limit: db error', e instanceof Error ? e.message : 'unknown');
		return failOpen;
	}
}
