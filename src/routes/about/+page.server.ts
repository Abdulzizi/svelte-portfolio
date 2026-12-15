import { chapters as defaults, type Chapter } from '$lib/about-story';
import { listChapters } from '$lib/server/story';
import type { PageServerLoad } from './$types';

export const prerender = false;

const og = {
	title: 'About | Abdul Jawad Azizi',
	description: 'I am Abdul Jawad Azizi, a full stack developer in Jakarta. What I build, where I ship, and the stack I work in.'
};

export const load: PageServerLoad = async ({ setHeaders }) => {
	setHeaders({ 'cache-control': 'public, max-age=0, s-maxage=60, stale-while-revalidate=300' });
	try {
		const rows = await listChapters();
		if (rows.length > 0) {
			const chapters: Chapter[] = rows.map((r) => ({
				id: r.id,
				kicker: r.kicker,
				big: r.big,
				text: r.body,
				variant: r.variant
			}));
			return { chapters, og };
		}
	} catch (err) {
		console.error('about load failed', err);
	}
	return { chapters: defaults, og };
};
