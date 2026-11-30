<script lang="ts">
	import { enhance } from '$app/forms';
	import type { SubmitFunction } from '@sveltejs/kit';
	import ConfirmDelete from '$lib/components/admin/ConfirmDelete.svelte';
	import Field from '$lib/components/admin/Field.svelte';
	import { focusInvalid } from '$lib/components/admin/enhance';
	import StoryPreview from '$lib/components/preview/StoryPreview.svelte';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();

	const errs = (scope: string) =>
		form && 'scope' in form && 'errors' in form && form.scope === scope ? (form.errors ?? {}) : {};

	const saved = (id: string) => !!form && 'ok' in form && 'scope' in form && form.scope === id;

	const run = (reset: boolean): SubmitFunction => () => async ({ result, update, formElement }) => {
		await update({ reset });
		await focusInvalid(result, formElement);
	};
</script>

<svelte:head>
	<title>Story | Admin</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<div class="head">
	<h1 class="font-hand text-3xl font-extrabold leading-none">
		Sto<span class="text-[var(--accent)]">ry</span>
	</h1>
	{#if data.chapters.length === 0}
		<form method="POST" action="?/seed" use:enhance>
			<button type="submit" class="new font-hand font-extrabold">Load defaults</button>
		</form>
	{/if}
</div>

{#if form && 'error' in form && form.error}
	<p class="err font-mono" role="alert">{form.error}</p>
{/if}

{#snippet fields(c: { kicker: string; big: string; body: string; variant: string } | null, e: Record<string, string[] | undefined>, p: string)}
	<Field id={`${p}-kicker`} label="Kicker" error={e.kicker?.[0]}>
		{#snippet children(a)}
			<input id={`${p}-kicker`} name="kicker" maxlength="40" required value={c?.kicker ?? ''} {...a} />
		{/snippet}
	</Field>
	<Field id={`${p}-big`} label="Big line" error={e.big?.[0]}>
		{#snippet children(a)}
			<input id={`${p}-big`} name="big" maxlength="160" required value={c?.big ?? ''} {...a} />
		{/snippet}
	</Field>
	<Field id={`${p}-body`} label="Body" error={e.body?.[0]}>
		{#snippet children(a)}
			<textarea id={`${p}-body`} name="body" rows="4" maxlength="600" required {...a}>{c?.body ?? ''}</textarea>
		{/snippet}
	</Field>
	<Field id={`${p}-variant`} label="Variant" error={e.variant?.[0]}>
		{#snippet children(a)}
			<select id={`${p}-variant`} name="variant" value={c?.variant ?? 'text'} {...a}>
				<option value="text">Text</option>
				<option value="now">Now (live panel)</option>
				<option value="next">Next (links)</option>
			</select>
		{/snippet}
	</Field>
	<StoryPreview />
{/snippet}

{#if data.chapters.length === 0}
	<p class="empty font-mono">No chapters yet. Load the defaults or add one below.</p>
{/if}

<ul class="rows">
	{#each data.chapters as c, i (c.id)}
		<li class="row">
			<form method="POST" action="?/update" use:enhance={run(false)}>
				<input type="hidden" name="id" value={c.id} />
				<p class="num font-mono">{String(i + 1).padStart(2, '0')}</p>
				{@render fields(c, errs(c.id), c.id)}
				<div class="actions">
					<button type="submit" class="act font-mono">Save</button>
					{#if saved(c.id)}<span class="ok font-mono" role="status">Saved</span>{/if}
				</div>
			</form>
			<div class="actions">
				<form method="POST" action="?/move" use:enhance={run(false)}>
					<input type="hidden" name="id" value={c.id} />
					<input type="hidden" name="dir" value="up" />
					<button type="submit" class="act font-mono" disabled={i === 0} aria-label={`Move ${c.kicker} up`}>Up</button>
				</form>
				<form method="POST" action="?/move" use:enhance={run(false)}>
					<input type="hidden" name="id" value={c.id} />
					<input type="hidden" name="dir" value="down" />
					<button type="submit" class="act font-mono" disabled={i === data.chapters.length - 1} aria-label={`Move ${c.kicker} down`}>Down</button>
				</form>
				<ConfirmDelete name={c.kicker} id={c.id} />
			</div>
		</li>
	{/each}
</ul>

<h2 class="sub font-mono">Add chapter</h2>
<form method="POST" action="?/create" class="add" use:enhance={run(true)}>
	{@render fields(null, errs('new'), 'new')}
	<div class="actions">
		<button type="submit" class="act font-mono">Add</button>
	</div>
</form>

<style>
	.rows {
		margin: 0 0 2.5rem;
	}
	.row {
		display: grid;
		padding: 1.25rem 0.25rem;
		align-items: stretch;
	}
	.row > form,
	.add {
		display: grid;
		gap: 0.75rem;
	}
	.num {
		margin: 0;
		font-size: 0.6875rem;
		letter-spacing: 0.2em;
		color: var(--accent);
	}
	.sub {
		margin: 0 0 1rem;
		font-size: 0.75rem;
		letter-spacing: 0.2em;
		text-transform: uppercase;
		color: var(--ink-dim);
	}
</style>
