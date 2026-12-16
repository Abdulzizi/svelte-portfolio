import { fail, redirect } from '@sveltejs/kit';
import { SESSION_COOKIE, destroySession } from '$lib/server/auth';
import { getCvMeta } from '$lib/server/cv';
import { countUnread, listRecentUnread } from '$lib/server/messages';
import { getPost, listAllPosts, stampPublishedAt, updatePost } from '$lib/server/posts';
import { listRecentProjects, projectCounts } from '$lib/server/projects';
import { chapterCount, experienceCount, messageTotal, postStats, safe, storageUsed } from '$lib/server/stats';
import { UUID } from '$lib/uuid';
import type { Actions, PageServerLoad } from './$types';

export const prerender = false;

export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.admin) throw redirect(303, '/admin/login');
	const [counts, recentProjects, posts, unread, unreadList, total, postAgg, experience, chapters, cv, storage] =
		await Promise.all([
			safe(projectCounts()),
			safe(listRecentProjects(5)),
			safe(listAllPosts()),
			safe(countUnread()),
			safe(listRecentUnread(3)),
			safe(messageTotal()),
			safe(postStats()),
			safe(experienceCount()),
			safe(chapterCount()),
			safe(getCvMeta()),
			safe(storageUsed())
		]);
	const postRows = posts.ok ? posts.value : [];
	const recent = [
		...(recentProjects.ok ? recentProjects.value : []).map((p) => ({
			type: 'Project' as const,
			id: p.id,
			title: p.title,
			updatedAt: p.updatedAt,
			href: `/admin/projects/${p.id}`
		})),
		...postRows.map((p) => ({
			type: 'Post' as const,
			id: p.id,
			title: p.title,
			updatedAt: p.updatedAt,
			href: `/admin/posts/${p.id}`
		}))
	]
		.sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())
		.slice(0, 5);
	return {
		stats: { projects: counts, unread, total, postAgg, experience, chapters, cv, storage },
		unreadMessages: unreadList.ok ? unreadList.value : [],
		recent,
		drafts: postRows.filter((p) => !p.published).map((p) => ({ id: p.id, title: p.title }))
	};
};

export const actions: Actions = {
	logout: async ({ cookies, locals }) => {
		const id = locals.sessionId ?? cookies.get(SESSION_COOKIE);
		if (id) await destroySession(id);
		cookies.delete(SESSION_COOKIE, { path: '/' });
		locals.admin = false;
		locals.sessionId = null;
		throw redirect(303, '/admin/login');
	},

	publish: async ({ request, locals }) => {
		if (!locals.admin) throw redirect(303, '/admin/login');
		const form = await request.formData();
		const id = form.get('id');
		if (typeof id !== 'string' || !UUID.test(id)) {
			return fail(400, { error: 'Missing post id.' });
		}
		const post = await getPost(id);
		if (!post) return fail(404, { error: 'Not found.' });
		await updatePost(id, { published: true, publishedAt: stampPublishedAt(true, post.publishedAt) });
		return { ok: true };
	}
};
