<script lang="ts">
	import { motionPref } from '$lib/motion-pref.svelte';
	import { magnetic } from '$lib/actions/magnetic';
</script>

<button
	type="button"
	class="chrome-toggle font-mono"
	data-chrome
	use:magnetic
	onclick={() => motionPref.toggle()}
	aria-label="Reduce motion"
	aria-pressed={motionPref.off}
>
	{#if motionPref.off}
		<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
			<line x1="5" y1="12" x2="19" y2="12" />
		</svg>
	{:else}
		<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
			<path d="M2 12c2-4 4-4 6 0s4 4 6 0 4-4 6 0" />
		</svg>
	{/if}
</button>

<style>
	.chrome-toggle { --toggle-offset: 3.5rem; view-transition-name: motion-toggle; }
</style>
