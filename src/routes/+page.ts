import type { PageLoad } from './$types';

// Home grid is fully static — prerender it.
export const prerender = true;

export const load: PageLoad = () => ({
	og: {
		title: 'Abdul Jawad Azizi | Full Stack Developer in Jakarta (Laravel, Vue, SvelteKit)',
		description: 'Abdul Jawad Azizi is a full stack developer in Jakarta building Laravel and Vue products end to end, now rebuilding a 19M-user petition platform.'
	}
});
