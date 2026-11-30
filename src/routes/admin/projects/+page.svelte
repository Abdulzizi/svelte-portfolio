<script lang="ts">
	import { deserialize } from '$app/forms';
	import ConfirmDelete from '$lib/components/admin/ConfirmDelete.svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	let err = $state('');

	let items = $derived(data.projects.map((p) => ({ ...p })));
	let dragId = $state<string | null>(null);
	let status = $state('');
	let saveSeq = 0;
	let pending: Promise<void> = Promise.resolve();

	function save() {
		pending = pending.then(send);
	}

	async function send() {
		const seq = ++saveSeq;
		status = 'Saving…';
		const body = new FormData();
		body.set('ids', JSON.stringify(items.map((p) => p.id)));
		try {
			const res = await fetch('?/reorder', {
				method: 'POST',
				body,
				headers: { 'x-sveltekit-action': 'true' }
			});
			const result = deserialize(await res.text());
			if (seq !== saveSeq) return;
			status =
				result.type === 'success'
					? 'Saved'
					: result.type === 'failure'
						? String(result.data?.error ?? 'Could not save order.')
						: 'Could not save order.';
		} catch {
			if (seq === saveSeq) status = 'Could not save order.';
		}
	}

	function move(from: number, to: number) {
		if (from === to || from < 0 || to < 0 || to >= items.length) return;
		if (items[from].featured !== items[to].featured || items[from].kind !== items[to].kind) {
			status = 'Can only reorder within the same group';
			return;
		}
		const next = [...items];
		const [item] = next.splice(from, 1);
		next.splice(to, 0, item);
		items = next.map((p, i) => ({ ...p, rank: i }));
		save();
	}

	function onDrop(e: DragEvent, toId: string) {
		e.preventDefault();
		if (!dragId) return;
		move(
			items.findIndex((p) => p.id === dragId),
			items.findIndex((p) => p.id === toId)
		);
		dragId = null;
	}
</script>

<svelte:head>
	<title>Projects | Admin</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<div class="head">
	<h1 class="font-hand text-3xl font-extrabold leading-none">
		Pro<span class="text-[var(--accent)]">jects</span>
	</h1>
	<a href="/admin/projects/new" class="new font-hand font-extrabold">New project</a>
</div>

{#if data.projects.length === 0}
	<p class="empty font-mono">No projects yet. Create the first one.</p>
{:else}
	<p class="status font-mono" role="status">{status}</p>
	{#if err}<p class="err font-mono" role="alert">{err}</p>{/if}
	<ul class="rows">
		<li class="row headrow font-mono">
			<span></span>
			<span>Title</span>
			<span>Year</span>
			<span>Stack</span>
			<span>Rank</span>
			<span class="col-feat">Featured</span>
			<span class="col-act">Actions</span>
		</li>
		{#each items as p, i (p.id)}
			<li
				class="row"
				class:dragging={dragId === p.id}
				ondragover={(e) => dragId && e.preventDefault()}
				ondrop={(e) => onDrop(e, p.id)}
			>
				<span
					class="handle font-mono"
					draggable="true"
					aria-hidden="true"
					ondragstart={(e) => {
						dragId = p.id;
						if (e.dataTransfer) {
							e.dataTransfer.effectAllowed = 'move';
							e.dataTransfer.setDragImage((e.currentTarget as HTMLElement).parentElement!, 0, 0);
						}
					}}
					ondragend={() => (dragId = null)}
				>
					⋮⋮
				</span>
				<span class="titlecell">
					<a href={`/admin/projects/${p.id}`} class="title">{p.title}</a>
					<span class="badge font-mono" class:exp={p.kind === 'experience'}>{p.kind === 'experience' ? 'Experience' : 'Project'}</span>
				</span>
				<span class="meta font-mono">{p.year}</span>
				<span class="meta font-mono stack">{p.stack.join(' · ')}</span>
				<span class="meta font-mono">{p.rank}</span>
				<span class="col-feat">
					{#if p.featured}
						<span class="dot"></span><span class="sr-only">Featured</span>
					{:else}
						<span class="dot off"></span><span class="sr-only">Not featured</span>
					{/if}
				</span>
				<span class="col-act actions">
					<button
						type="button"
						class="act font-mono"
						aria-label={`Move ${p.title} up`}
						disabled={i === 0 || items[i - 1].featured !== p.featured || items[i - 1].kind !== p.kind}
						onclick={() => move(i, i - 1)}
					>
						Up
					</button>
					<button
						type="button"
						class="act font-mono"
						aria-label={`Move ${p.title} down`}
						disabled={i === items.length - 1 || items[i + 1].featured !== p.featured || items[i + 1].kind !== p.kind}
						onclick={() => move(i, i + 1)}
					>
						Down
					</button>
					<a href={`/admin/projects/${p.id}`} class="act font-mono">Edit</a>
					<ConfirmDelete name={p.title} id={p.id} onerror={(m) => (err = m)} />
				</span>
			</li>
		{/each}
	</ul>
{/if}

<style>
	.row {
		display: grid;
		grid-template-columns: 1.25rem minmax(8rem, 2fr) 4rem minmax(6rem, 2fr) 3rem 5rem auto;
	}
	.headrow {
		font-size: 0.625rem;
		letter-spacing: 0.2em;
		text-transform: uppercase;
		color: var(--ink-dim);
	}
	.status {
		min-height: 1rem;
		margin: 0 0 0.75rem;
		font-size: 0.6875rem;
		letter-spacing: 0.15em;
		text-transform: uppercase;
		color: var(--ink-dim);
	}
	.handle {
		cursor: grab;
		color: var(--ink-dim);
		letter-spacing: -0.15em;
	}
	.handle:hover {
		color: var(--ink);
	}
	.row.dragging {
		opacity: 0.4;
	}
	.title {
		color: var(--ink);
		font-weight: 600;
		transition: color 0.2s ease;
	}
	.title:hover {
		color: var(--accent);
	}
	.titlecell {
		display: flex;
		align-items: baseline;
		flex-wrap: wrap;
		gap: 0.25rem 0.6rem;
		min-width: 0;
	}
	.badge {
		font-size: 0.5625rem;
		letter-spacing: 0.15em;
		text-transform: uppercase;
		border: 1px solid var(--line);
		color: var(--ink-dim);
		padding: 0.1rem 0.4rem;
	}
	.badge.exp {
		border-color: var(--accent);
		color: var(--accent);
	}
	.meta {
		font-size: 0.6875rem;
		letter-spacing: 0.1em;
		color: var(--ink-dim);
	}
	.stack {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.col-feat,
	.col-act {
		display: flex;
		align-items: center;
	}
	@media (max-width: 720px) {
		.row {
			grid-template-columns: 1fr auto;
			grid-auto-rows: min-content;
		}
		.headrow,
		.handle {
			display: none;
		}
		.meta,
		.col-feat {
			grid-column: 1;
		}
		.col-act {
			grid-column: 2;
			flex-wrap: wrap;
			justify-content: flex-end;
			max-width: 9rem;
			grid-row: 1 / span 2;
			align-items: start;
		}
	}
</style>
