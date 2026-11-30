<script lang="ts">
	import PostForm from '$lib/components/admin/PostForm.svelte';
	import type { ActionData } from './$types';

	let { form }: { form: ActionData } = $props();
</script>

<svelte:head>
	<title>New post | Admin</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<div class="head stack">
	<a href="/admin/posts" class="back font-mono">← Posts</a>
	<h1 class="font-hand text-3xl font-extrabold leading-none">
		New <span class="text-[var(--accent)]">post</span>
	</h1>
</div>

<PostForm {form} />
