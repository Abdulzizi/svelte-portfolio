<script lang="ts">
	import { deserialize, enhance } from '$app/forms';
	import type { SubmitFunction } from '@sveltejs/kit';
	import type { Variant } from '$lib/about-story';
	import ConfirmDelete from '$lib/components/admin/ConfirmDelete.svelte';
	import Field from '$lib/components/admin/Field.svelte';
	import { actionError, focusInvalid } from '$lib/components/admin/enhance';
	import StoryPreview from '$lib/components/preview/StoryPreview.svelte';
	import { splitLines } from '$lib/validation';
	import type { ActionData, PageData } from './$types';

	type ChapterRow = PageData['chapters'][number];
	type Draft = { kicker: string; big: string; body: string; variant: Variant; itemsText: string };

	let { data, form }: { data: PageData; form: ActionData } = $props();

	const toDraft = (c: ChapterRow): Draft => ({
		kicker: c.kicker,
		big: c.big,
		body: c.body,
		variant: c.variant,
		itemsText: (c.items ?? []).join('\n')
	});

	// svelte-ignore state_referenced_locally
	let items = $state<ChapterRow[]>(data.chapters.map((c) => ({ ...c })));
	let drafts = $state<Record<string, Draft>>({});
	let openIds = $state<Record<string, boolean>>({});
	let addOpen = $state(false);
	let newDraft = $state<Draft>({ kicker: '', big: '', body: '', variant: 'text', itemsText: '' });
	let dragId = $state<string | null>(null);
	let status = $state('');
	let orderErr = $state('');
	let saveSeq = 0;
	let pending: Promise<void> = Promise.resolve();

	$effect(() => {
		items = data.chapters.map((c) => ({ ...c }));
		const activeErrScope = form && 'scope' in form && 'errors' in form ? form.scope : null;
		const nextDrafts: Record<string, Draft> = {};
		for (const c of data.chapters) {
			nextDrafts[c.id] = activeErrScope === c.id && drafts[c.id] ? drafts[c.id] : toDraft(c);
		}
		drafts = nextDrafts;
		if (activeErrScope === 'new') addOpen = true;
	});

	const errs = (scope: string) =>
		form && 'scope' in form && 'errors' in form && form.scope === scope ? (form.errors ?? {}) : {};

	const saved = (id: string) => !!form && 'ok' in form && 'scope' in form && form.scope === id;

	const variantLabel: Record<Variant, string> = {
		text: 'Text',
		interests: 'Interests',
		now: 'Now',
		next: 'Next'
	};

	function toggleEdit(c: ChapterRow) {
		if (!drafts[c.id]) drafts[c.id] = toDraft(c);
		openIds[c.id] = !openIds[c.id];
	}

	function saveOrder() {
		pending = pending.then(sendOrder);
	}

	async function sendOrder() {
		const seq = ++saveSeq;
		status = 'Saving…';
		orderErr = '';
		const body = new FormData();
		body.set('ids', JSON.stringify(items.map((c) => c.id)));
		try {
			const res = await fetch('?/reorder', {
				method: 'POST',
				body,
				headers: { 'x-sveltekit-action': 'true' }
			});
			const result = deserialize(await res.text());
			if (seq !== saveSeq) return;
			if (result.type === 'success') {
				status = 'Order saved';
			} else {
				status = '';
				orderErr =
					result.type === 'failure'
						? String(result.data?.error ?? 'Could not save order.')
						: 'Could not save order.';
			}
		} catch {
			if (seq === saveSeq) {
				status = '';
				orderErr = 'Could not save order.';
			}
		}
	}

	function move(from: number, to: number) {
		if (from === to || from < 0 || to < 0 || to >= items.length) return;
		const next = [...items];
		const [item] = next.splice(from, 1);
		next.splice(to, 0, item);
		items = next.map((c, i) => ({ ...c, rank: i }));
		saveOrder();
	}

	function onDrop(e: DragEvent, toId: string) {
		e.preventDefault();
		if (!dragId) return;
		move(
			items.findIndex((c) => c.id === dragId),
			items.findIndex((c) => c.id === toId)
		);
		dragId = null;
	}

	const updateRun: SubmitFunction = () => async ({ result, update, formElement }) => {
		await update({ reset: false });
		await focusInvalid(result, formElement);
	};

	const createRun: SubmitFunction = () => async ({ result, update, formElement }) => {
		await update({ reset: false });
		if (result.type === 'success') {
			newDraft = { kicker: '', big: '', body: '', variant: 'text', itemsText: '' };
			addOpen = false;
		} else {
			await focusInvalid(result, formElement);
		}
	};
</script>

<svelte:head>
	<title>Story | Admin</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<div class="head">
	<div>
		<h1 class="font-hand text-3xl font-extrabold leading-none">
			Sto<span class="text-[var(--accent)]">ry</span>
		</h1>
		<p class="subtitle font-mono">Chapters shown on the About page.</p>
	</div>
	<div class="head-actions">
		<a href="/about" target="_blank" rel="noopener" class="act font-mono">View /about ↗</a>
		{#if items.length === 0}
			<form method="POST" action="?/seed" use:enhance>
				<button type="submit" class="new font-hand font-extrabold">Load defaults</button>
			</form>
		{:else}
			<ConfirmDelete name="current story chapters" action="?/reset" label="Reset to default story" cls="act" />
		{/if}
	</div>
</div>

{#if form && 'error' in form && form.error}
	<p class="err font-mono" role="alert">{form.error}</p>
{/if}
{#if orderErr}
	<p class="err font-mono" role="alert">{orderErr}</p>
{/if}
{#if form && 'reset' in form && form.reset}
	<p class="ok font-mono" role="status">Story reset to default chapters.</p>
{/if}
{#if status}
	<p class="status font-mono" role="status">{status}</p>
{/if}

{#if items.length === 0}
	<p class="empty font-mono">No chapters yet. Load the defaults or add one below.</p>
{:else}
	<ul class="rows">
		{#each items as c, i (c.id)}
			{@const isOpen = !!openIds[c.id]}
			{@const draft = drafts[c.id] ?? toDraft(c)}
			{@const e = errs(c.id)}
			<li
				class="row"
				class:dragging={dragId === c.id}
				ondragover={(ev) => dragId && ev.preventDefault()}
				ondrop={(ev) => onDrop(ev, c.id)}
			>
				<div class="summary">
					<span
						class="handle font-mono"
						draggable="true"
						aria-hidden="true"
						ondragstart={(ev) => {
							dragId = c.id;
							if (ev.dataTransfer) {
								ev.dataTransfer.effectAllowed = 'move';
								ev.dataTransfer.setDragImage((ev.currentTarget as HTMLElement).closest('li')!, 0, 0);
							}
						}}
						ondragend={() => (dragId = null)}
					>
						⋮⋮
					</span>
					<span class="num font-mono">{String(i + 1).padStart(2, '0')}</span>
					<div class="summary-main">
						<div class="summary-top">
							<span class="kicker-lbl font-mono">{c.kicker}</span>
							<span class="badge font-mono" class:hi={c.variant !== 'text'}>
								{variantLabel[c.variant]}
								{#if c.variant === 'interests' && c.items?.length}
									· {c.items.length}
								{/if}
							</span>
							{#if saved(c.id)}
								<span class="ok font-mono" role="status">Saved</span>
							{/if}
						</div>
						<p class="big-lbl font-hand font-extrabold">{c.big}</p>
					</div>
					<div class="actions">
						<button
							type="button"
							class="act font-mono"
							disabled={i === 0}
							aria-label={`Move ${c.kicker} up`}
							onclick={() => move(i, i - 1)}
						>
							Up
						</button>
						<button
							type="button"
							class="act font-mono"
							disabled={i === items.length - 1}
							aria-label={`Move ${c.kicker} down`}
							onclick={() => move(i, i + 1)}
						>
							Down
						</button>
						<button
							type="button"
							class="act font-mono"
							aria-expanded={isOpen}
							onclick={() => toggleEdit(c)}
						>
							{isOpen ? 'Close' : 'Edit'}
						</button>
						<ConfirmDelete name={c.kicker} id={c.id} onerror={(m) => (orderErr = m)} />
					</div>
				</div>

				{#if isOpen}
					<div class="edit-grid">
						<form method="POST" action="?/update" class="edit-form" use:enhance={updateRun}>
							<input type="hidden" name="id" value={c.id} />
							<Field id={`${c.id}-kicker`} label="Kicker" error={e.kicker?.[0]}>
								{#snippet children(a)}
									<input id={`${c.id}-kicker`} name="kicker" maxlength="40" required bind:value={draft.kicker} {...a} />
								{/snippet}
							</Field>
							<Field id={`${c.id}-big`} label="Big line" error={e.big?.[0]}>
								{#snippet children(a)}
									<input id={`${c.id}-big`} name="big" maxlength="160" required bind:value={draft.big} {...a} />
								{/snippet}
							</Field>
							<Field id={`${c.id}-body`} label="Body" error={e.body?.[0]}>
								{#snippet children(a)}
									<textarea id={`${c.id}-body`} name="body" rows="4" maxlength="600" required bind:value={draft.body} {...a}></textarea>
								{/snippet}
							</Field>
							<Field id={`${c.id}-variant`} label="Variant" error={e.variant?.[0]}>
								{#snippet children(a)}
									<select id={`${c.id}-variant`} name="variant" bind:value={draft.variant} {...a}>
										<option value="text">Text</option>
										<option value="interests">Interests (pillars grid)</option>
										<option value="now">Now (live panel)</option>
										<option value="next">Next (links)</option>
									</select>
								{/snippet}
							</Field>
							{#if draft.variant === 'interests'}
								<Field
									id={`${c.id}-items`}
									label="Interest pillars"
									hint="one per line · Title | Description (max 8)"
									error={e.items?.[0]}
								>
									{#snippet children(a)}
										<textarea id={`${c.id}-items`} name="items" rows="5" bind:value={draft.itemsText} {...a}></textarea>
									{/snippet}
								</Field>
							{/if}
							<div class="actions">
								<button type="submit" class="save font-hand font-extrabold">Save chapter</button>
								<button type="button" class="act font-mono" onclick={() => (openIds[c.id] = false)}>Close</button>
							</div>
						</form>

						<StoryPreview
							kicker={draft.kicker}
							big={draft.big}
							body={draft.body}
							variant={draft.variant}
							items={splitLines(draft.itemsText)}
							index={i}
						/>
					</div>
				{/if}
			</li>
		{/each}
	</ul>
{/if}

<section class="add-section">
	<div class="add-head">
		<h2 class="sub font-mono">Add chapter</h2>
		<button type="button" class="new font-hand font-extrabold" aria-expanded={addOpen} onclick={() => (addOpen = !addOpen)}>
			{addOpen ? 'Cancel' : 'New chapter'}
		</button>
	</div>

	{#if addOpen}
		{@const ne = errs('new')}
		<div class="edit-grid">
			<form method="POST" action="?/create" class="edit-form" use:enhance={createRun}>
				<Field id="new-kicker" label="Kicker" error={ne.kicker?.[0]}>
					{#snippet children(a)}
						<input id="new-kicker" name="kicker" maxlength="40" required bind:value={newDraft.kicker} {...a} />
					{/snippet}
				</Field>
				<Field id="new-big" label="Big line" error={ne.big?.[0]}>
					{#snippet children(a)}
						<input id="new-big" name="big" maxlength="160" required bind:value={newDraft.big} {...a} />
					{/snippet}
				</Field>
				<Field id="new-body" label="Body" error={ne.body?.[0]}>
					{#snippet children(a)}
						<textarea id="new-body" name="body" rows="4" maxlength="600" required bind:value={newDraft.body} {...a}></textarea>
					{/snippet}
				</Field>
				<Field id="new-variant" label="Variant" error={ne.variant?.[0]}>
					{#snippet children(a)}
						<select id="new-variant" name="variant" bind:value={newDraft.variant} {...a}>
							<option value="text">Text</option>
							<option value="interests">Interests (pillars grid)</option>
							<option value="now">Now (live panel)</option>
							<option value="next">Next (links)</option>
						</select>
					{/snippet}
				</Field>
				{#if newDraft.variant === 'interests'}
					<Field
						id="new-items"
						label="Interest pillars"
						hint="one per line · Title | Description (max 8)"
						error={ne.items?.[0]}
					>
						{#snippet children(a)}
							<textarea id="new-items" name="items" rows="5" bind:value={newDraft.itemsText} {...a}></textarea>
						{/snippet}
					</Field>
				{/if}
				<div class="actions">
					<button type="submit" class="save font-hand font-extrabold">Add chapter</button>
				</div>
			</form>

			<StoryPreview
				kicker={newDraft.kicker}
				big={newDraft.big}
				body={newDraft.body}
				variant={newDraft.variant}
				items={splitLines(newDraft.itemsText)}
				index={items.length}
			/>
		</div>
	{/if}
</section>

<style>
	.subtitle {
		margin: 0.45rem 0 0;
		font-size: 0.75rem;
		letter-spacing: 0.1em;
		color: var(--ink-dim);
	}
	.head-actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.75rem 1rem;
	}
	.status {
		margin: 0 0 0.75rem;
		font-size: 0.6875rem;
		letter-spacing: 0.15em;
		text-transform: uppercase;
		color: var(--accent);
	}
	.rows {
		margin: 0 0 2.5rem;
	}
	.row {
		padding: 0.9rem 0.25rem;
	}
	.row.dragging {
		opacity: 0.45;
	}
	.summary {
		display: grid;
		grid-template-columns: 1.25rem 2rem minmax(0, 1fr) auto;
		align-items: center;
		gap: 0.75rem;
	}
	.handle {
		cursor: grab;
		color: var(--ink-dim);
		letter-spacing: -0.15em;
	}
	.handle:hover {
		color: var(--ink);
	}
	.num {
		font-size: 0.75rem;
		letter-spacing: 0.15em;
		color: var(--accent);
	}
	.summary-main {
		min-width: 0;
	}
	.summary-top {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem;
	}
	.kicker-lbl {
		font-size: 0.6875rem;
		letter-spacing: 0.16em;
		text-transform: uppercase;
		color: var(--ink-dim);
	}
	.badge {
		font-size: 0.5625rem;
		letter-spacing: 0.15em;
		text-transform: uppercase;
		border: 1px solid var(--line);
		color: var(--ink-dim);
		padding: 0.1rem 0.4rem;
	}
	.badge.hi {
		border-color: var(--accent);
		color: var(--accent);
	}
	.big-lbl {
		margin: 0.25rem 0 0;
		font-size: 1.25rem;
		line-height: 1.15;
		color: var(--ink);
		overflow-wrap: anywhere;
	}
	.edit-grid {
		display: grid;
		gap: 1.5rem;
		margin-top: 1.25rem;
		padding-top: 1.25rem;
		border-top: 1px dashed var(--line);
		align-items: start;
	}
	@media (min-width: 960px) {
		.edit-grid {
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
			gap: 2rem;
		}
	}
	.edit-form {
		display: grid;
		gap: 0.85rem;
	}
	.add-section {
		border-top: 1px solid var(--line);
		padding-top: 1.5rem;
	}
	.add-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
	}
	.sub {
		margin: 0;
		font-size: 0.75rem;
		letter-spacing: 0.2em;
		text-transform: uppercase;
		color: var(--ink-dim);
	}
	@media (max-width: 720px) {
		.summary {
			grid-template-columns: 2rem minmax(0, 1fr);
		}
		.handle {
			display: none;
		}
		.summary .actions {
			grid-column: 1 / -1;
			justify-content: flex-start;
		}
	}
</style>
