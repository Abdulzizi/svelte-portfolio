<script lang="ts">
	import ConfirmDelete from '$lib/components/admin/ConfirmDelete.svelte';
	import PostForm from '$lib/components/admin/PostForm.svelte';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();

	const p = $derived(data.post);
</script>

<svelte:head>
	<title>{p.title} | Admin</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<div class="head stack">
	<a href="/admin/posts" class="back font-mono">← Posts</a>
	<a href={`/blog/${p.slug}`} target="_blank" rel="noopener" class="back font-mono">{p.published ? 'View' : 'Preview'} ↗</a>
	<h1 class="font-hand text-3xl font-extrabold leading-none">{p.title}</h1>
</div>

<PostForm {form} post={p} action="?/save" />

<div class="delete-zone">
	<ConfirmDelete name={p.title} label="Delete post" cls="delete" />
</div>
