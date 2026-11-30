import { fail, redirect } from '@sveltejs/kit';
import { postFormValues, postFromFormData, postSchema } from '$lib/validation';
import type { PostErrors } from '$lib/validation';
import { createPost, slugExists, stampPublishedAt } from '$lib/server/posts';
import { cleanBody } from '$lib/server/sanitize';
import { deleteImage, resolveImage } from '$lib/server/uploads';
import type { Actions, PageServerLoad } from './$types';

export const prerender = false;

export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.admin) throw redirect(303, '/admin/login');
};

export const actions: Actions = {
	default: async ({ request, locals }) => {
		if (!locals.admin) throw redirect(303, '/admin/login');

		const form = await request.formData();
		const parsed = postSchema.safeParse(postFromFormData(form));
		if (!parsed.success) {
			const errors: PostErrors = parsed.error.flatten().fieldErrors;
			return fail(400, { errors, values: postFormValues(form) });
		}

		// Slug uniqueness (posts.slug is UNIQUE — fail nicely before the DB does).
		if (await slugExists(parsed.data.slug)) {
			const errors: PostErrors = { slug: ['That slug is already taken'] };
			return fail(400, { errors, values: postFormValues(form) });
		}

		const body = cleanBody(parsed.data.body);

		const img = await resolveImage(form, null);
		if ('error' in img) {
			const errors: PostErrors = { image: [img.error] };
			return fail(400, { errors, values: postFormValues(form) });
		}

		try {
			await createPost({
				title: parsed.data.title,
				slug: parsed.data.slug,
				excerpt: parsed.data.excerpt,
				body,
				coverImage: img.path,
				published: parsed.data.published,
				publishedAt: stampPublishedAt(parsed.data.published, null)
			});
		} catch (e) {
			await deleteImage(img.path);
			const code = (e as { code?: string; cause?: { code?: string } }).cause?.code ?? (e as { code?: string }).code;
			if (code !== '23505') throw e;
			const errors: PostErrors = { slug: ['That slug is already taken'] };
			return fail(400, { errors, values: postFormValues(form) });
		}
		throw redirect(303, '/admin/posts');
	}
};
