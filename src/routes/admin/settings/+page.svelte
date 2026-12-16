<script lang="ts">
	import { enhance } from '$app/forms';
	import Field from '$lib/components/admin/Field.svelte';
	import { focusInvalid } from '$lib/components/admin/enhance';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();
	let saving = $state(false);

	const errors = $derived(form && 'errors' in form ? (form.errors ?? {}) : {});
	const v = $derived(form?.values ?? data.settings);

	const fields = [
		{ name: 'email', label: 'Email', type: 'email', max: 254 },
		{ name: 'githubUrl', label: 'GitHub URL', type: 'url', max: 300 },
		{ name: 'linkedinUrl', label: 'LinkedIn URL', type: 'url', max: 300 },
		{ name: 'instagramUrl', label: 'Instagram URL', type: 'url', max: 300 },
		{ name: 'availability', label: 'Availability', type: 'text', max: 80 }
	] as const;
</script>

<svelte:head>
	<title>Settings | Admin</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<h1 class="font-hand mb-8 text-3xl font-extrabold leading-none">
	Sett<span class="text-[var(--accent)]">ings</span>
</h1>

{#if form && 'error' in form && form.error}
	<p class="err font-mono" role="alert">{form.error}</p>
{/if}
{#if form && 'ok' in form && form.ok}
	<p class="ok font-mono" role="status">Settings saved.</p>
{/if}

<form
	method="POST"
	use:enhance={() => {
		saving = true;
		return async ({ result, update, formElement }) => {
			await update({ reset: false });
			saving = false;
			await focusInvalid(result, formElement);
		};
	}}
>
	{#each fields as f (f.name)}
		<Field id={f.name} label={f.label} error={errors[f.name]?.[0]}>
			{#snippet children(a)}
				<input id={f.name} name={f.name} type={f.type} maxlength={f.max} required value={v[f.name]} {...a} />
			{/snippet}
		</Field>
	{/each}
	<div>
		<button type="submit" class="save font-hand font-extrabold" disabled={saving}>{saving ? 'Saving' : 'Save'}</button>
	</div>
</form>

<style>
	form {
		display: grid;
		gap: 0.75rem;
		max-width: 36rem;
	}
	.ok {
		margin-bottom: 1rem;
	}
</style>
