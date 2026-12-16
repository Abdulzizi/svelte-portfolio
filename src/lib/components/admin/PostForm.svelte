<script lang="ts">
	import { MAX_IMAGE_BYTES } from '$lib/images';
	import { enhance } from '$app/forms';
	import PostPreview from '$lib/components/preview/PostPreview.svelte';
	import RichEditor from '$lib/components/RichEditor.svelte';
	import type { Post } from '$lib/server/db/schema';
	import type { PostErrors, postFormValues } from '$lib/validation';
	import Field from './Field.svelte';
	import { focusInvalid } from './enhance';

	let {
		form,
		post,
		action = undefined
	}: {
		form: { errors?: PostErrors; values?: ReturnType<typeof postFormValues> } | null | undefined;
		post?: Post;
		action?: string;
	} = $props();
	let submitting = $state(false);
	let sizeError = $state('');

	let v = $derived(form?.values);
	let e = $derived(form?.errors);
</script>

<PostPreview existingImage={post?.coverImage ?? null} publishedAt={post?.publishedAt ?? post?.createdAt ?? null}>
<form
	method="POST"
	{action}
	class="form"
	enctype="multipart/form-data"
	novalidate
	use:enhance={({ formData, cancel }) => {
		const img = formData.get('image');
		if (img instanceof File && img.size > MAX_IMAGE_BYTES) {
			sizeError = 'Image must be 4 MB or smaller.';
			cancel();
			return;
		}
		sizeError = '';
		submitting = true;
		return async ({ result, update, formElement }) => {
			await update();
			submitting = false;
			await focusInvalid(result, formElement);
		};
	}}
>
	<Field id="title" label="Title" error={e?.title?.[0]}>
		{#snippet children(a)}
			<input id="title" name="title" type="text" required value={v?.title ?? post?.title ?? ''} {...a} />
		{/snippet}
	</Field>

	<Field
		id="slug"
		label="Slug"
		hint={post ? 'URL path' : 'URL path, auto from title if blank'}
		error={e?.slug?.[0]}
	>
		{#snippet children(a)}
			<input
				id="slug"
				name="slug"
				type="text"
				placeholder={post ? undefined : 'auto from title'}
				value={v?.slug ?? post?.slug ?? ''}
				{...a}
			/>
		{/snippet}
	</Field>

	<Field id="excerpt" label="Excerpt" error={e?.excerpt?.[0]}>
		{#snippet children(a)}
			<textarea id="excerpt" name="excerpt" rows="3" required {...a}>{v?.excerpt ?? post?.excerpt ?? ''}</textarea>
		{/snippet}
	</Field>

	<div class="field">
		<span class="cap">Body <em class="hint font-mono">: optional rich text</em></span>
		<RichEditor name="body" value={v?.body ?? post?.body ?? ''} />
	</div>

	<Field id="image" label="Cover image" hint="jpeg / png / webp, ≤4MB" error={sizeError || e?.image?.[0]}>
		{#snippet children(a)}
			{#if post?.coverImage}
				<img class="preview" src={post.coverImage} alt="Current cover" width="400" height="225" />
				<label class="checkbox" for="removeImage">
					<input id="removeImage" name="removeImage" type="checkbox" />
					<span>Remove image</span>
				</label>
			{/if}
			<input id="image" type="file" name="image" accept="image/png,image/jpeg,image/webp" {...a} />
		{/snippet}
	</Field>

	<label class="checkbox" for="published">
		<input id="published" name="published" type="checkbox" checked={v?.published ?? post?.published ?? false} />
		<span>Published</span>
	</label>

	<div class="actions">
		<button type="submit" class="save font-hand font-extrabold" disabled={submitting}>
			{submitting ? 'Saving' : post ? 'Save changes' : 'Create post'}
		</button>
		<a href="/admin/posts" class="cancel font-mono">Cancel</a>
	</div>
</form>
</PostPreview>
