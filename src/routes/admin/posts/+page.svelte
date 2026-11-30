<script lang="ts">
	import ConfirmDelete from '$lib/components/admin/ConfirmDelete.svelte';
	import { fmtDate } from '$lib/date';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	let err = $state('');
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
	{#if err}<p class="err font-mono" role="alert">{err}</p>{/if}
	<ul class="rows">
		<li class="row headrow font-mono">
			<span>Title</span>
			<span>Slug</span>
			<span>Date</span>
			<span class="col-pub">Published</span>
			<span class="col-act">Actions</span>
		</li>
		{#each data.posts as p (p.id)}
			<li class="row">
				<a href={`/admin/posts/${p.id}`} class="title">{p.title}</a>
				<span class="meta font-mono slug">{p.slug}</span>
				<span class="meta font-mono">{fmtDate(p.published ? p.publishedAt : p.createdAt)}</span>
				<span class="col-pub">
					{#if p.published}
						<span class="dot"></span><span class="sr-only">Published</span>
					{:else}
						<span class="dot off"></span><span class="sr-only">Draft</span>
					{/if}
				</span>
				<span class="col-act actions">
					<a href={`/admin/posts/${p.id}`} class="act font-mono">Edit</a>
					<ConfirmDelete name={p.title} id={p.id} onerror={(m) => (err = m)} />
				</span>
			</li>
		{/each}
	</ul>
{/if}

<style>
	.row {
		display: grid;
		grid-template-columns: minmax(8rem, 2fr) minmax(6rem, 2fr) 6rem 5rem auto;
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
	}
	@media (max-width: 720px) {
		.row {
			grid-template-columns: 1fr auto;
			grid-auto-rows: min-content;
		}
		.headrow {
			display: none;
		}
		.meta,
		.col-pub {
			grid-column: 1;
		}
		.col-act {
			grid-column: 2;
			grid-row: 1 / span 2;
			align-items: start;
		}
	}
</style>
