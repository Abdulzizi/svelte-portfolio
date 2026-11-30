<script lang="ts">
	import type { Snippet } from 'svelte';

	type Attrs = { 'aria-invalid'?: 'true'; 'aria-describedby'?: string };

	let {
		id,
		label,
		hint = '',
		error = '',
		children
	}: { id: string; label: string; hint?: string; error?: string; children: Snippet<[Attrs]> } =
		$props();

	const attrs = $derived<Attrs>(
		error ? { 'aria-invalid': 'true', 'aria-describedby': `${id}-err` } : {}
	);
</script>

<div class="field">
	<label for={id}>{label}{#if hint} <em class="hint font-mono">: {hint}</em>{/if}</label>
	{@render children(attrs)}
	{#if error}<span class="err" id={`${id}-err`}>{error}</span>{/if}
</div>
