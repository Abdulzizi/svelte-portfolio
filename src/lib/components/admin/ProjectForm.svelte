<script lang="ts">
	import { MAX_IMAGE_BYTES } from '$lib/images';
	import { enhance } from '$app/forms';
	import ProjectPreview from '$lib/components/preview/ProjectPreview.svelte';
	import RichEditor from '$lib/components/RichEditor.svelte';
	import type { Project } from '$lib/server/db/schema';
	import type { ProjectErrors, projectFormValues } from '$lib/validation';
	import Field from './Field.svelte';
	import { focusInvalid } from './enhance';

	let {
		form,
		project,
		action = undefined
	}: {
		form: { errors?: ProjectErrors; values?: ReturnType<typeof projectFormValues> } | null | undefined;
		project?: Project;
		action?: string;
	} = $props();
	let submitting = $state(false);
	let sizeError = $state('');

	let v = $derived(form?.values);
	let e = $derived(form?.errors);
	let picked = $state<string>();
	const kind = $derived(picked ?? form?.values?.kind ?? project?.kind ?? 'project');
	const isExp = $derived(kind === 'experience');
</script>

<ProjectPreview existingImage={project?.imagePath ?? null}>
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
			const hasContent =
				project &&
				(project.body || project.problem || project.result || project.imagePath || project.featured);
			if (
				hasContent &&
				project.kind !== 'experience' &&
				formData.get('kind') === 'experience' &&
				!window.confirm('Switching to Experience removes problem, result, body and image.')
			) {
				cancel();
				return;
			}
			submitting = true;
			return async ({ result, update, formElement }) => {
				await update();
				submitting = false;
				await focusInvalid(result, formElement);
			};
		}}
	>
		<Field id="kind" label="Kind" error={e?.kind?.[0]}>
			{#snippet children(a)}
				<select id="kind" name="kind" value={kind} onchange={(ev) => (picked = ev.currentTarget.value)} {...a}>
					<option value="project">Project</option>
					<option value="experience">Experience</option>
				</select>
			{/snippet}
		</Field>

		{#if isExp}
			<Field id="company" label="Company" error={e?.company?.[0]}>
				{#snippet children(a)}
					<input id="company" name="company" type="text" required value={v?.company ?? project?.company ?? ''} {...a} />
				{/snippet}
			</Field>
		{/if}

		<Field id="title" label="Title" error={e?.title?.[0]}>
			{#snippet children(a)}
				<input id="title" name="title" type="text" required value={v?.title ?? project?.title ?? ''} {...a} />
			{/snippet}
		</Field>

		<div class="grid2">
			<Field id="role" label="Role" error={e?.role?.[0]}>
				{#snippet children(a)}
					<input id="role" name="role" type="text" required value={v?.role ?? project?.role ?? ''} {...a} />
				{/snippet}
			</Field>
			<Field id="year" label="Year" error={e?.year?.[0]}>
				{#snippet children(a)}
					<input id="year" name="year" type="text" required value={v?.year ?? project?.year ?? ''} {...a} />
				{/snippet}
			</Field>
		</div>

		<Field id="stack" label="Stack" hint="one per line or comma-separated" error={e?.stack?.[0]}>
			{#snippet children(a)}
				<textarea id="stack" name="stack" rows="3" required {...a}>{v?.stack ?? project?.stack.join('\n') ?? ''}</textarea>
			{/snippet}
		</Field>

		<Field
			id="impact"
			label="Impact"
			hint={isExp ? '2-3 outcomes, one per line' : ''}
			error={e?.impact?.[0]}
		>
			{#snippet children(a)}
				{#if isExp}
					<textarea id="impact" name="impact" rows="4" required {...a}>{v?.impact ?? project?.impact ?? ''}</textarea>
				{:else}
					<input id="impact" name="impact" type="text" required value={v?.impact ?? project?.impact ?? ''} {...a} />
				{/if}
			{/snippet}
		</Field>

		{#if !isExp}
			<Field id="problem" label="Problem" error={e?.problem?.[0]}>
				{#snippet children(a)}
					<textarea id="problem" name="problem" rows="3" required {...a}>{v?.problem ?? project?.problem ?? ''}</textarea>
				{/snippet}
			</Field>

			<Field id="result" label="Result" error={e?.result?.[0]}>
				{#snippet children(a)}
					<textarea id="result" name="result" rows="3" required {...a}>{v?.result ?? project?.result ?? ''}</textarea>
				{/snippet}
			</Field>

			<div class="field">
				<span class="cap">Body <em class="hint font-mono">: optional rich text</em></span>
				<RichEditor name="body" value={v?.body ?? project?.body ?? ''} />
			</div>

			<Field id="image" label="Image" hint="jpeg / png / webp, ≤4MB" error={sizeError || e?.image?.[0]}>
				{#snippet children(a)}
					{#if project?.imagePath}
						<img class="preview" src={project.imagePath} alt="Current project" width="400" height="300" />
						<label class="checkbox" for="removeImage">
							<input id="removeImage" name="removeImage" type="checkbox" />
							<span>Remove image</span>
						</label>
					{/if}
					<input id="image" type="file" name="image" accept="image/png,image/jpeg,image/webp" {...a} />
				{/snippet}
			</Field>
		{/if}

		<div class="grid2">
			{#if !isExp}
				<label class="checkbox feat" for="featured">
					<input id="featured" name="featured" type="checkbox" checked={v?.featured ?? project?.featured ?? false} />
					<span>Featured</span>
				</label>
			{:else}
				<span></span>
			{/if}
			<Field id="rank" label="Rank" error={e?.rank?.[0]}>
				{#snippet children(a)}
					<input id="rank" name="rank" type="number" step="1" value={v?.rank ?? String(project?.rank ?? 0)} {...a} />
				{/snippet}
			</Field>
		</div>

		<div class="actions">
			<button type="submit" class="save font-hand font-extrabold" disabled={submitting}>
				{submitting ? 'Saving' : project ? 'Save changes' : 'Create project'}
			</button>
			<a href="/admin/projects" class="cancel font-mono">Cancel</a>
		</div>
	</form>
</ProjectPreview>

<style>
	.grid2 {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 1.25rem;
	}
	.feat {
		align-self: end;
		padding-bottom: 0.625rem;
	}
	@media (max-width: 560px) {
		.grid2 {
			grid-template-columns: 1fr;
		}
	}
</style>
