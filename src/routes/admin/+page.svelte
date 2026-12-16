<script lang="ts">
	import { enhance } from '$app/forms';
	import { actionError } from '$lib/components/admin/enhance';
	import { fmtDate } from '$lib/date';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	let err = $state('');
	let publishing = $state<string | null>(null);

	const na = 'n/a';
	const mb = (n: number) => (n / 1048576).toFixed(n < 104858 ? 2 : 1);
	const st = $derived(data.stats);
	const tiles = $derived([
		{ label: 'Unread messages', value: st.unread.ok ? st.unread.value : na, href: '/admin/inbox' },
		{ label: 'Total messages', value: st.total.ok ? st.total.value : na, href: '/admin/inbox' },
		{
			label: 'Drafts waiting',
			value: st.postAgg.ok ? st.postAgg.value.drafts : na,
			href: '/admin/posts'
		},
		{ label: 'Posts published', value: st.postAgg.ok ? st.postAgg.value.published : na, href: '/admin/posts' },
		{
			label: 'Last publish',
			value: !st.postAgg.ok ? na : fmtDate(st.postAgg.value.lastPublished) || 'none',
			href: '/admin/posts',
			small: true
		},
		{ label: 'Projects', value: st.projects.ok ? st.projects.value.total : na, href: '/admin/projects' },
		{ label: 'Experience', value: st.experience.ok ? st.experience.value : na, href: '/admin/projects' },
		{ label: 'Story chapters', value: st.chapters.ok ? st.chapters.value : na, href: '/admin/story' },
		{
			label: 'CV status',
			value: !st.cv.ok ? na : st.cv.value ? 'Custom' : 'Bundled',
			href: '/admin/cv',
			small: true
		},
		{
			label: 'Upload storage',
			value: st.storage.ok
				? `${st.storage.value.truncated ? '≥ ' : ''}${mb(st.storage.value.bytes)} MB`
				: 'unavailable',
			href: '/admin/projects',
			small: true
		}
	]);
</script>

<svelte:head>
	<title>Dashboard | Admin</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<div class="head">
	<h1 class="font-hand text-3xl font-extrabold leading-none">
		Dash<span class="text-[var(--accent)]">board</span>
	</h1>
	<div class="quick">
		<a href="/admin/posts/new" class="new font-hand font-extrabold">New post</a>
		<a href="/admin/projects/new" class="new font-hand font-extrabold">New project</a>
		<a href="/admin/story" class="new font-hand font-extrabold">Edit story</a>
		<a href="/admin/cv" class="new font-hand font-extrabold">Upload CV</a>
	</div>
</div>

<ul class="tiles">
	{#each tiles as t (t.label)}
		<li class="tile">
			<a href={t.href} class="tile-link" aria-label={`${t.label}: ${t.value}`}>
				<span class="num font-hand font-extrabold" class:small={t.small}>{t.value}</span>
				<span class="label font-mono">{t.label}</span>
			</a>
		</li>
	{/each}
</ul>

<section class="section">
	<div class="sec-head">
		<h2 class="sect font-mono">Unread inbox</h2>
		<a href="/admin/inbox" class="sec-link font-mono">Open inbox →</a>
	</div>
	{#if data.unreadMessages.length === 0}
		<p class="empty font-mono">All caught up.</p>
	{:else}
		<ul class="rows">
			{#each data.unreadMessages as m (m.id)}
				<li class="row">
					<span class="who">
						<span class="dot"></span>
						<a href="/admin/inbox" class="title">{m.name}</a>
					</span>
					<span class="meta font-mono">{m.email}</span>
					<span class="snippet">{m.body}</span>
					<span class="meta font-mono">{fmtDate(m.createdAt)}</span>
				</li>
			{/each}
		</ul>
	{/if}
</section>

<section class="section">
	<h2 class="sect font-mono">Recent edits</h2>
	{#if data.recent.length === 0}
		<p class="empty font-mono">Nothing yet.</p>
	{:else}
		<ul class="rows">
			{#each data.recent as r (r.type + r.id)}
				<li class="row">
					<span class="type font-mono">{r.type}</span>
					<a href={r.href} class="title">{r.title}</a>
					<span class="meta font-mono">{fmtDate(r.updatedAt)}</span>
				</li>
			{/each}
		</ul>
	{/if}
</section>

<section class="section">
	<h2 class="sect font-mono">Drafts waiting</h2>
	{#if data.drafts.length === 0}
		<p class="empty font-mono">No drafts.</p>
	{:else}
		{#if err}<p class="err font-mono" role="alert">{err}</p>{/if}
		<ul class="rows">
			{#each data.drafts as d (d.id)}
				<li class="row">
					<a href={`/admin/posts/${d.id}`} class="title">{d.title}</a>
					<a href={`/admin/posts/${d.id}`} class="act font-mono">Edit</a>
					<form
						method="POST"
						action="?/publish"
						use:enhance={() => {
							publishing = d.id;
							return async ({ result, update }) => {
								err = actionError(result);
								await update();
								publishing = null;
							};
						}}
					>
						<input type="hidden" name="id" value={d.id} />
						<button type="submit" class="pub font-mono" disabled={publishing === d.id}>Publish</button>
					</form>
				</li>
			{/each}
		</ul>
	{/if}
</section>

<style>
	.quick {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem;
	}
	.tiles {
		list-style: none;
		margin: 0 0 2.5rem;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(9rem, 1fr));
		border-top: 1px solid var(--line);
		border-left: 1px solid var(--line);
	}
	.tile {
		border-right: 1px solid var(--line);
		border-bottom: 1px solid var(--line);
	}
	.tile-link {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
		padding: 1rem;
		height: 100%;
		transition: background-color 0.2s ease;
	}
	.tile-link:hover {
		background: var(--surface);
	}
	.tile-link:hover .num {
		color: var(--accent);
	}
	.num {
		font-size: 2rem;
		line-height: 1;
		transition: color 0.2s ease;
	}
	.num.small {
		font-size: 1.125rem;
		line-height: 2rem;
	}
	.label,
	.sect,
	.type {
		font-size: 0.625rem;
		letter-spacing: 0.2em;
		text-transform: uppercase;
		color: var(--ink-dim);
	}
	.section {
		margin-bottom: 2.5rem;
	}
	.sec-head {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 1rem;
		margin-bottom: 0.75rem;
	}
	.sec-head .sect {
		margin: 0;
	}
	.sec-link {
		font-size: 0.6875rem;
		letter-spacing: 0.15em;
		text-transform: uppercase;
		color: var(--ink-dim);
	}
	.sec-link:hover {
		color: var(--accent);
	}
	.sect {
		margin: 0 0 0.75rem;
		font-weight: 400;
	}
	.row {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 0.5rem 1rem;
		padding: 0.75rem 0.25rem;
		border-bottom: 1px solid var(--line);
	}
	.who {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
	}
	.type {
		width: 4.5rem;
	}
	.title {
		flex: 1;
		min-width: 8rem;
		color: var(--ink);
		font-weight: 600;
		transition: color 0.2s ease;
	}
	.title:hover {
		color: var(--accent);
	}
	.snippet {
		flex: 2 1 14rem;
		font-size: 0.875rem;
		color: var(--ink-dim);
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.meta {
		font-size: 0.6875rem;
		letter-spacing: 0.1em;
		color: var(--ink-dim);
	}
	.act,
	.pub {
		font-size: 0.6875rem;
		letter-spacing: 0.15em;
		text-transform: uppercase;
		color: var(--ink-dim);
		background: none;
		border: none;
		padding: 0;
		cursor: pointer;
		transition: color 0.2s ease;
	}
	.act:hover {
		color: var(--ink);
	}
	.pub {
		border: 1px solid var(--accent);
		color: var(--accent);
		padding: 0.25rem 0.75rem;
		min-height: 2.25rem;
		transition: background-color 0.2s ease, color 0.2s ease;
	}
	.pub:disabled {
		opacity: 0.5;
	}
	.pub:hover:not(:disabled) {
		background: var(--accent);
		color: var(--bg);
	}
</style>
