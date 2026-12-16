<script lang="ts">
	import { onMount } from 'svelte';
	import type { Snippet } from 'svelte';
	import { fmtDate } from '$lib/date';
	import { loadSanitizer, type Sanitizer } from '$lib/preview-sanitize';
	import { readingTime } from '$lib/reading-time';
	import { slugify } from '$lib/validation';

	let {
		children,
		existingImage = null,
		publishedAt = null
	}: { children: Snippet; existingImage?: string | null; publishedAt?: Date | string | null } = $props();

	let wrap: HTMLDivElement;
	let open = $state(false);
	let f = $state<Record<string, string>>({});
	let removeImg = $state(false);
	let objectUrl = $state<string | null>(null);
	let pickedFile: File | null = null;
	let purify = $state.raw<Sanitizer | null>(null);

	const field = (n: string) => f[n] ?? '';
	const titleText = $derived(field('title') || 'Untitled post');
	const slugPreview = $derived(
		field('slug').trim() ? slugify(field('slug')) : slugify(field('title')) || 'post-slug'
	);
	const excerptText = $derived(field('excerpt'));
	const published = $derived(field('published') === 'on' || field('published') === 'true');
	const previewImage = $derived(objectUrl ?? (removeImg ? null : existingImage));
	const bodyHtml = $derived(purify && field('body') ? purify(field('body')) : '');
	const minutes = $derived(readingTime(bodyHtml || excerptText || titleText));

	function read() {
		const el = wrap?.querySelector('form');
		if (!el) return;
		const fd = new FormData(el);
		const next: Record<string, string> = {};
		for (const [k, v] of fd) if (typeof v === 'string') next[k] = v;
		f = next;
		removeImg = fd.get('removeImage') === 'on';
		const fileInput = el.querySelector<HTMLInputElement>('input[type="file"][name="image"]');
		const file = fileInput?.files?.[0] ?? null;
		if (file !== pickedFile) {
			if (objectUrl) URL.revokeObjectURL(objectUrl);
			objectUrl = file && file.size > 0 ? URL.createObjectURL(file) : null;
			pickedFile = file;
		}
	}

	function later() {
		queueMicrotask(read);
	}

	onMount(() => {
		open = matchMedia('(min-width: 1100px)').matches;
		read();
		loadSanitizer().then((fn) => (purify = fn));
		return () => {
			if (objectUrl) URL.revokeObjectURL(objectUrl);
		};
	});
</script>

<div class="wrap" class:open bind:this={wrap} oninput={later} onchange={later} onreset={later} role="presentation">
	<div class="editor">{@render children()}</div>
	<aside class="side" aria-label="Public preview">
		<button type="button" class="toggle font-mono" aria-expanded={open} onclick={() => (open = !open)}>
			{open ? 'Hide preview' : 'Preview'}
		</button>
		{#if open}
			<p class="note font-mono">Article preview · sanitized like the public page</p>
			<article class="post-prev">
				<div class="badges font-mono">
					<span class="pill" class:pub={published}>{published ? 'Published' : 'Draft'}</span>
					<span class="meta">{fmtDate(publishedAt ?? new Date())}</span>
					<span class="meta">{minutes} min read</span>
				</div>
				<p class="slug font-mono">/blog/{slugPreview}</p>
				<p class="headline font-hand font-extrabold">{titleText}</p>
				{#if previewImage}
					<img class="cover" src={previewImage} alt={`${titleText} cover preview`} />
				{/if}
				{#if bodyHtml}
					<div class="body">{@html bodyHtml}</div>
				{:else if excerptText}
					<p class="lead">{excerptText}</p>
				{/if}
			</article>
		{/if}
	</aside>
</div>

<style>
	.wrap {
		display: grid;
		gap: 1.5rem;
		align-items: start;
	}
	.wrap.open {
		grid-template-columns: minmax(0, 1fr);
	}
	@media (min-width: 1100px) {
		.wrap.open {
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
			gap: 2.5rem;
		}
		.wrap.open .side {
			position: sticky;
			top: 1.5rem;
			max-height: calc(100dvh - 3rem);
			overflow-y: auto;
		}
	}
	.side {
		display: grid;
		gap: 1rem;
		align-content: start;
		order: -1;
	}
	@media (min-width: 1100px) {
		.side {
			order: 0;
		}
	}
	.toggle {
		justify-self: start;
		font-size: 0.75rem;
		letter-spacing: 0.2em;
		text-transform: uppercase;
		color: var(--accent);
		border: 1px solid var(--accent);
		background: none;
		padding: 0.4rem 1rem;
		min-height: 2.75rem;
		cursor: pointer;
	}
	.toggle:hover {
		background: var(--accent);
		color: var(--bg);
	}
	.toggle:focus-visible {
		outline: 2px solid var(--accent);
		outline-offset: 2px;
	}
	.note {
		margin: 0;
		font-size: 0.75rem;
		letter-spacing: 0.15em;
		text-transform: uppercase;
		color: var(--ink-dim);
	}
	.post-prev {
		border: 1px solid var(--line);
		background: var(--bg);
		color: var(--ink);
		padding: 1.5rem;
		min-width: 0;
	}
	.badges {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem 0.9rem;
		font-size: 0.7rem;
		letter-spacing: 0.15em;
		text-transform: uppercase;
		color: var(--ink-dim);
	}
	.pill {
		border: 1px solid var(--line);
		padding: 0.15rem 0.5rem;
	}
	.pill.pub {
		border-color: var(--accent);
		color: var(--accent);
	}
	.slug {
		margin-top: 0.75rem;
		font-size: 0.75rem;
		color: var(--ink-dim);
		overflow-wrap: anywhere;
	}
	.headline {
		margin-top: 0.75rem;
		font-size: clamp(1.6rem, 4vw, 2.5rem);
		line-height: 1.04;
		letter-spacing: -0.02em;
		overflow-wrap: anywhere;
	}
	.cover {
		display: block;
		width: 100%;
		aspect-ratio: 16 / 9;
		object-fit: cover;
		border: 1px solid var(--line);
		margin-top: 1.25rem;
	}
	.lead {
		margin-top: 1.25rem;
		color: var(--ink-dim);
		font-style: italic;
		line-height: 1.6;
		overflow-wrap: anywhere;
	}
	.body {
		margin-top: 1.25rem;
		padding-top: 1rem;
		border-top: 1px solid var(--line);
		color: var(--ink);
		line-height: 1.7;
		overflow-wrap: anywhere;
	}
	.body :global(p) {
		margin: 0 0 1rem;
	}
	.body :global(p:last-child) {
		margin-bottom: 0;
	}
	.body :global(a) {
		color: var(--accent);
		text-decoration: underline;
	}
	.body :global(h2),
	.body :global(h3) {
		font-family: var(--font-hand);
		font-weight: 800;
		margin: 1.25rem 0 0.5rem;
	}
	.body :global(ul),
	.body :global(ol) {
		margin: 0.5rem 0 1rem 1.25rem;
	}
	.body :global(ul) {
		list-style: disc;
	}
	.body :global(ol) {
		list-style: decimal;
	}
	.body :global(img) {
		display: block;
		max-width: 100%;
		height: auto;
		border: 1px solid var(--line);
		margin: 1rem 0;
	}
</style>
