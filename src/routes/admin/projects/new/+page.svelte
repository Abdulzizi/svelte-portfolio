<script lang="ts">
	import ProjectForm from '$lib/components/admin/ProjectForm.svelte';
	import type { ActionData } from './$types';

	let { form }: { form: ActionData } = $props();
</script>

<svelte:head>
	<title>New project | Admin</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<div class="head stack">
	<a href="/admin/projects" class="back font-mono">← Projects</a>
	<h1 class="font-hand text-3xl font-extrabold leading-none">
		New <span class="text-[var(--accent)]">project</span>
	</h1>
</div>

<ProjectForm {form} />
