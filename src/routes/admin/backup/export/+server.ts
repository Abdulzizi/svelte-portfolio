import { json } from '@sveltejs/kit';
import { buildExport, gzipExport } from '$lib/server/backup';
import type { RequestHandler } from './$types';

export const prerender = false;

export const GET: RequestHandler = async ({ locals }) => {
	if (!locals.admin) return json({ error: 'Unauthorized' }, { status: 401 });
	return new Response(new Uint8Array(gzipExport(await buildExport())), {
		headers: {
			'Content-Type': 'application/gzip',
			'Content-Disposition': `attachment; filename="site-backup-${new Date().toISOString().slice(0, 10)}.json.gz"`,
			'Cache-Control': 'no-store'
		}
	});
};
