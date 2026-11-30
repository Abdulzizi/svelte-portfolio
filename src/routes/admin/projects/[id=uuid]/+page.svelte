<script lang="ts">
	import ConfirmDelete from '$lib/components/admin/ConfirmDelete.svelte';
	import ProjectForm from '$lib/components/admin/ProjectForm.svelte';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();

	const p = $derived(data.project);
</script>

<svelte:head>
	<title>{p.title} | Admin</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<div class="head stack">
	<a href="/admin/projects" class="back font-mono">← Projects</a>
	<h1 class="font-hand text-3xl font-extrabold leading-none">{p.title}</h1>
</div>

<ProjectForm {form} project={p} action="?/save" />

<div class="delete-zone">
	<ConfirmDelete name={p.title} label="Delete project" cls="delete" />
</div>
