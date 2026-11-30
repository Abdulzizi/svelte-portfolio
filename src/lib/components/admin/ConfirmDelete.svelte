<script lang="ts">
	import { enhance } from '$app/forms';
	import { tick } from 'svelte';
	import { actionError } from './enhance';

	let {
		name,
		id = '',
		action = '?/delete',
		label = 'Delete',
		cls = 'act',
		onerror
	}: {
		name: string;
		id?: string;
		action?: string;
		label?: string;
		cls?: string;
		onerror?: (message: string) => void;
	} = $props();

	let armed = $state(false);
	let trigger = $state<HTMLButtonElement>();
	let confirmBtn = $state<HTMLButtonElement>();

	async function arm() {
		armed = true;
		await tick();
		confirmBtn?.focus();
	}

	async function disarm() {
		armed = false;
		await tick();
		trigger?.focus();
	}
</script>

<svelte:window
	onkeydown={(ev) => {
		if (armed && ev.key === 'Escape') disarm();
	}}
/>

<form
	method="POST"
	class="confirm"
	{action}
	use:enhance={() =>
		async ({ result, update }) => {
			const message = actionError(result);
			onerror?.(message);
			if (message) await disarm();
			else armed = false;
			await update();
		}}
>
	{#if id}<input type="hidden" name="id" value={id} />{/if}
	{#if armed}
		<button
			type="submit"
			class="{cls} danger font-mono"
			aria-label={`Confirm delete ${name}`}
			bind:this={confirmBtn}
		>
			Confirm
		</button>
		<button type="button" class="{cls} font-mono" onclick={disarm}>Cancel</button>
	{:else}
		<button
			type="button"
			class="{cls} font-mono"
			aria-label={`Delete ${name}`}
			bind:this={trigger}
			onclick={arm}
		>
			{label}
		</button>
	{/if}
</form>
