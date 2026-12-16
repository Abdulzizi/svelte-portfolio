<script lang="ts">
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	const sections = [
		{ p: 'work', d: 'selected projects and experience' },
		{ p: 'connect', d: 'contact and social links' },
		{ p: 'about', d: 'who I am, interests and what keeps me curious' },
		{ p: 'blog', d: 'notes on building and shipping' }
	];
</script>

<svelte:head>
	<title>{data.og.title}</title>
	<meta name="description" content={data.og.description} />
</svelte:head>

<main id="main-content" class="min-h-[100dvh] overflow-y-auto lg:overflow-hidden bg-transparent text-[var(--ink)] relative">
	<h1 class="sr-only">Abdul Jawad Azizi</h1>

	<div class="grid-wrap min-h-[100dvh] z-0">
		{#each sections as { p, d }, i}
			<a href={`/${p}`} id={p} class="grid-section relative flex items-center justify-center border-[1px] border-[var(--line)] p-6 lg:p-12" style="--d: {i * 70}ms">
				<h2 class="grid-title font-hand tracking-tight">{p}<span class="sr-only">: {d}</span></h2>
			</a>
		{/each}
	</div>

	<p class="intro font-mono">Abdul Jawad Azizi, full stack developer in Jakarta. Laravel and Vue, end to end. Rebuilding a 19M-user petition platform.</p>
</main>

<style>
	.grid-wrap { display: flex; flex-wrap: wrap; }
	.intro { position: absolute; left: 50%; bottom: 2.75rem; transform: translateX(-50%); width: max-content; max-width: calc(100% - 5rem); margin: 0; font-size: 0.7rem; line-height: 1.4; text-align: center; color: var(--ink-dim); pointer-events: none; z-index: 6; }
	.grid-section { min-width: 0; flex: 1 1 50%; transition: flex 0.45s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.35s ease, background-color 0.35s ease; min-height: 50vh; }
	/* Entrance: staggered rise+fade on load. transform/opacity only, --d per panel. */
	.grid-section { animation: panel-in 0.5s cubic-bezier(0.22, 1, 0.36, 1) both; animation-delay: var(--d, 0ms); }
	.grid-wrap:has(.grid-section:focus-visible) .grid-section:not(:focus-visible) { flex: 0.7 1 35%; opacity: 0.7; }
	.grid-section:focus-visible { flex: 1.6 1 60%; z-index: 5; background-color: var(--surface); outline: 2px solid var(--accent); outline-offset: -4px; }
	.grid-title { font-size: clamp(2.25rem, 6vw, 5rem); line-height: 1; text-transform: uppercase; font-weight: 500; transition: color 0.35s ease; position: relative; }
	/* Signature detail: accent underline grows from the left on hover/focus. */
	.grid-title::after {
		content: ""; position: absolute; left: 0; bottom: -0.15em; height: 2px; width: 100%;
		background: var(--accent); transform: scaleX(0); transform-origin: left;
		transition: transform 0.35s cubic-bezier(0.22, 1, 0.36, 1);
	}
	.grid-section:focus-visible .grid-title { color: var(--accent); font-weight: 700; }
	.grid-section:focus-visible .grid-title::after { transform: scaleX(1); }

	:global(html[data-motion="off"]) .grid-title { font-weight: 700; }
	@media (prefers-reduced-motion: reduce) { .grid-title { font-weight: 700; } }

	@keyframes panel-in {
		from { opacity: 0; transform: translateY(1.25rem); }
		to { opacity: 1; transform: none; }
	}

	@media (hover: hover) and (pointer: fine) {
		.grid-wrap:has(.grid-section:hover) .grid-section:not(:hover) { flex: 0.7 1 35%; opacity: 0.7; }
		.grid-section:hover { flex: 1.6 1 60%; z-index: 5; background-color: var(--surface); }
		.grid-section:hover .grid-title { color: var(--accent); font-weight: 700; }
		.grid-section:hover .grid-title::after { transform: scaleX(1); }
	}

	/* Must stay last: same specificity as rules above, wins by order. */
	@media (max-width: 1023px) {
		.grid-section { flex: 1 1 100%; }
		.grid-wrap:has(.grid-section:is(:hover, :focus-visible)) .grid-section:not(:is(:hover, :focus-visible)) { flex: 1 1 100%; opacity: 1; }
		.grid-section:is(:hover, :focus-visible) { flex: 1 1 100%; }
	}
</style>
