import { redirect } from '@sveltejs/kit';
import { getCvFile } from '$lib/server/cv';
import type { RequestHandler } from './$types';

export const prerender = false;

export const GET: RequestHandler = async ({ request, setHeaders }) => {
	let row = null;
	try {
		row = await getCvFile();
	} catch (err) {
		console.error('cv load failed', err);
	}
	if (!row) {
		setHeaders({ 'cache-control': 'public, max-age=0, s-maxage=60' });
		throw redirect(302, '/abdul-jawad-azizi-cv.pdf');
	}
	const etag = `"cv-${row.updatedAt.getTime()}-${row.size}"`;
	const headers: Record<string, string> = {
		'Content-Type': 'application/pdf',
		'Content-Disposition': 'inline; filename="abdul-jawad-azizi-cv.pdf"',
		'Content-Length': String(row.size),
		ETag: etag,
		'Cache-Control': 'public, max-age=0, s-maxage=60, stale-while-revalidate=300'
	};
	if (request.headers.get('if-none-match') === etag) {
		return new Response(null, { status: 304, headers });
	}
	return new Response(new Uint8Array(row.data), { status: 200, headers });
};
