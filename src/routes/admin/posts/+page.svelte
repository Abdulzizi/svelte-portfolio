<script lang="ts">
	import { enhance } from '$app/forms';
	import ConfirmDelete from '$lib/components/admin/ConfirmDelete.svelte';
	import { actionError } from '$lib/components/admin/enhance';
	import { fmtDate } from '$lib/date';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	let err = $state('');
	let filter = $state<'all' | 'published' | 'drafts'>('all');
	let search = $state('');
	let togglingId = $state<string | null>(null);

	const pubCount = $derived(data.posts.filter((p) => p.published).length);
	const draftCount = $derived(data.posts.length - pubCount);

	const visible = $derived.by(() => {
		const q = search.trim().toLowerCase();
		return data.posts.filter((p) => {
			if (filter === 'published' && !p.published) return false;
			if (filter === 'drafts' && p.published) return false;
			if (!q) return true;
			return (
				p.title.toLowerCase().includes(q) ||
				p.slug.toLowerCase().includes(q) ||
				p.excerpt.toLowerCase().includes(q)
			);
		});
	});
</script>

<svelte:head>
	<title>Posts | Admin</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<div class="head">
	<h1 class="font-hand text-3xl font-extrabold leading-none">
		Po<span class="text-[var(--accent)]">sts</span>
	</h1>
	<a href="/admin/posts/new" class="new font-hand font-extrabold">New post</a>
</div>

{#if data.posts.length === 0}
	<p class="empty font-mono">No posts yet. Write the first one.</p>
{:else}
	<div class="toolbar">
		<div class="tabs" role="group" aria-label="Filter by status">
			<button type="button" class="tab font-mono" class:on={filter === 'all'} aria-pressed={filter === 'all'} onclick={() => (filter = 'all')}>
				All ({data.posts.length})
			</button>
			<button type="button" class="tab font-mono" class:on={filter === 'published'} aria-pressed={filter === 'published'} onclick={() => (filter = 'published')}>
				Published ({pubCount})
			</button>
			<button type="button" class="tab font-mono" class:on={filter === 'drafts'} aria-pressed={filter === 'drafts'} onclick={() => (filter = 'drafts')}>
				Drafts ({draftCount})
			</button>
		</div>
		<input
			type="search"
			class="search"
			placeholder="Search title, slug, excerpt…"
			aria-label="Search posts"
			bind:value={search}
		/>
	</div>

	{#if err}<p class="err font-mono" role="alert">{err}</p>{/if}

	{#if visible.length === 0}
		<p class="empty font-mono">No matching posts.</p>
	{:else}
		<ul class="rows">
			<li class="row headrow font-mono">
				<span>Title</span>
				<span>Slug</span>
				<span>Date</span>
				<span class="col-pub">Status</span>
				<span class="col-act">Actions</span>
			</li>
			{#each visible as p (p.id)}
				<li class="row">
					<a href={`/admin/posts/${p.id}`} class="title">{p.title}</a>
					<span class="meta font-mono slug">{p.slug}</span>
					<span class="meta font-mono">{fmtDate(p.published ? p.publishedAt : p.createdAt)}</span>
					<span class="col-pub">
						<span class="dot" class:off={!p.published}></span>
						<span class="meta font-mono">{p.published ? 'Live' : 'Draft'}</span>
					</span>
					<span class="col-act actions">
						<form
							method="POST"
							action="?/togglePublished"
							use:enhance={() => {
								togglingId = p.id;
								return async ({ result, update }) => {
									err = actionError(result);
									await update();
									togglingId = null;
								};
							}}
						>
							<input type="hidden" name="id" value={p.id} />
							<button type="submit" class="act font-mono" disabled={togglingId === p.id}>
								{p.published ? 'Unpublish' : 'Publish'}
							</button>
						</form>
						<a href={`/blog/${p.slug}`} target="_blank" rel="noopener" class="act font-mono">
							{p.published ? 'View ↗' : 'Preview ↗'}
						</a>
						<a href={`/admin/posts/${p.id}`} class="act font-mono">Edit</a>
						<ConfirmDelete name={p.title} id={p.id} onerror={(m) => (err = m)} />
					</span>
				</li>
			{/each}
		</ul>
	{/if}
{/if}

<style>
	.row {
		display: grid;
		grid-template-columns: minmax(8rem, 2fr) minmax(6rem, 1.5fr) 6rem 5.5rem auto;
	}
	.headrow {
		font-size: 0.625rem;
		letter-spacing: 0.2em;
		text-transform: uppercase;
		color: var(--ink-dim);
	}
	.title {
		color: var(--ink);
		font-weight: 600;
		transition: color 0.2s ease;
	}
	.title:hover {
		color: var(--accent);
	}
	.meta {
		font-size: 0.6875rem;
		letter-spacing: 0.1em;
		color: var(--ink-dim);
	}
	.slug {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.col-pub,
	.col-act {
		display: flex;
		align-items: center;
		gap: 0.45rem;
	}
	@media (max-width: 720px) {
		.row {
			grid-template-columns: 1fr;
			gap: 0.35rem;
		}
		.headrow {
			display: none;
		}
		.col-act {
			flex-wrap: wrap;
		}
	}
</style>
