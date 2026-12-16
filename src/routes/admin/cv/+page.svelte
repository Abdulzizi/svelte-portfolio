<script lang="ts">
	import { enhance } from '$app/forms';
	import ConfirmDelete from '$lib/components/admin/ConfirmDelete.svelte';
	import { fmtDate } from '$lib/date';
	import { MAX_IMAGE_BYTES } from '$lib/images';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();

	let busy = $state(false);
	let sizeError = $state('');
	let selectedFile = $state<File | null>(null);
	let dragging = $state(false);
	let fileInput = $state<HTMLInputElement>();

	function onPick(e: Event) {
		const file = (e.currentTarget as HTMLInputElement).files?.[0] ?? null;
		selectedFile = file;
		sizeError = file && file.size > MAX_IMAGE_BYTES ? 'CV must be 4 MB or smaller.' : '';
	}

	function onDrop(e: DragEvent) {
		e.preventDefault();
		dragging = false;
		const file = e.dataTransfer?.files?.[0];
		if (!file || !fileInput) return;
		const dt = new DataTransfer();
		dt.items.add(file);
		fileInput.files = dt.files;
		selectedFile = file;
		sizeError = file.size > MAX_IMAGE_BYTES ? 'CV must be 4 MB or smaller.' : '';
	}
</script>

<svelte:head>
	<title>CV | Admin</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<div class="head">
	<h1 class="font-hand text-3xl font-extrabold leading-none">
		C<span class="text-[var(--accent)]">V</span>
	</h1>
</div>

<p class="status font-mono">
	{#if data.cv}
		Custom CV live ({data.cv.filename}){data.cv.size ? ` · ${(data.cv.size / 1024).toFixed(0)} KB` : ''}{data.cv.updatedAt
			? ` · ${fmtDate(data.cv.updatedAt)}`
			: ''}
	{:else}
		No uploaded CV. Serving the bundled fallback.
	{/if}
	· <a href="/cv" target="_blank" rel="noopener noreferrer" class="view">View</a>
</p>

<form
	method="POST"
	action="?/upload"
	enctype="multipart/form-data"
	novalidate
	use:enhance={({ formData, cancel }) => {
		const cv = formData.get('cv');
		if (!(cv instanceof File) || cv.size === 0) {
			sizeError = 'Choose a PDF file first.';
			cancel();
			return;
		}
		if (cv.size > MAX_IMAGE_BYTES) {
			sizeError = 'CV must be 4 MB or smaller.';
			cancel();
			return;
		}
		sizeError = '';
		busy = true;
		return async ({ result, update }) => {
			await update();
			busy = false;
			if (result.type === 'success') {
				selectedFile = null;
				if (fileInput) fileInput.value = '';
			}
		};
	}}
>
	<span class="font-mono lbl">Replace CV (PDF, max 4 MB)</span>
	<label
		class="dropzone"
		class:dragging
		class:has-file={!!selectedFile}
		for="cv"
		ondragover={(e) => {
			e.preventDefault();
			dragging = true;
		}}
		ondragleave={() => (dragging = false)}
		ondrop={onDrop}
	>
		<span class="pick font-mono">{selectedFile ? 'Change PDF' : 'Choose PDF'}</span>
		<span class="drop-meta font-mono">
			{#if selectedFile}
				{selectedFile.name} · {(selectedFile.size / 1024).toFixed(0)} KB
			{:else}
				Drop a PDF here or click to browse · max 4 MB
			{/if}
		</span>
		<input
			id="cv"
			name="cv"
			type="file"
			accept="application/pdf,.pdf"
			class="sr-only"
			bind:this={fileInput}
			onchange={onPick}
		/>
	</label>
	{#if sizeError || form?.error}
		<p class="err font-mono" role="alert">{sizeError || form?.error}</p>
	{:else if form?.ok}
		<p class="okmsg font-mono" role="status">Uploaded and live now.</p>
	{:else if form?.reset}
		<p class="okmsg font-mono" role="status">Reverted to bundled CV.</p>
	{/if}
	<button type="submit" class="save font-hand font-extrabold" disabled={busy || !selectedFile}>
		{busy ? 'Uploading' : 'Upload CV'}
	</button>
</form>

{#if data.cv}
	<div class="delete-zone">
		<ConfirmDelete name="uploaded CV" action="?/reset" label="Revert to bundled CV" cls="delete" />
	</div>
{/if}

<style>
	.status {
		font-size: 0.8125rem;
		letter-spacing: 0.1em;
		color: var(--ink-dim);
		margin: 0 0 2rem;
	}
	.view {
		color: var(--accent);
	}
	form {
		display: grid;
		gap: 0.85rem;
		justify-items: start;
		max-width: 34rem;
	}
	.lbl {
		font-size: 0.6875rem;
		letter-spacing: 0.15em;
		text-transform: uppercase;
		color: var(--ink-dim);
	}
	.dropzone {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.85rem 1rem;
		width: 100%;
		padding: 1rem;
		border: 1px dashed var(--field-border);
		background: var(--surface);
		cursor: pointer;
		transition: border-color 0.2s ease, background-color 0.2s ease;
	}
	.dropzone:hover,
	.dropzone.dragging {
		border-color: var(--accent);
	}
	.dropzone.has-file {
		border-style: solid;
		border-color: var(--accent);
	}
	.dropzone:has(input:focus-visible) {
		outline: 2px solid var(--accent);
		outline-offset: 2px;
	}
	.pick {
		display: inline-flex;
		align-items: center;
		min-height: 2.5rem;
		padding: 0.4rem 0.9rem;
		border: 1px solid var(--field-border);
		background: var(--bg);
		color: var(--ink);
		font-size: 0.6875rem;
		letter-spacing: 0.15em;
		text-transform: uppercase;
	}
	.dropzone:hover .pick {
		border-color: var(--accent);
		color: var(--accent);
	}
	.drop-meta {
		font-size: 0.8125rem;
		color: var(--ink-dim);
		overflow-wrap: anywhere;
	}
	.dropzone.has-file .drop-meta {
		color: var(--ink);
	}
	.err {
		margin: 0;
		font-size: 0.8125rem;
		color: var(--danger);
	}
	.okmsg {
		margin: 0;
		font-size: 0.8125rem;
		color: var(--accent);
	}
</style>
