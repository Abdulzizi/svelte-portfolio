<script lang="ts">
	import { parseChapterItem, type Variant } from '$lib/about-story';

	let {
		kicker = '',
		big = '',
		body = '',
		variant = 'text',
		items = [],
		index = 0
	}: {
		kicker?: string;
		big?: string;
		body?: string;
		variant?: Variant;
		items?: string[];
		index?: number;
	} = $props();
</script>

<div class="card" aria-hidden="true">
	<p class="tag font-mono">Preview · {variant}</p>
	<p class="kicker font-mono">
		<span>{String(index + 1).padStart(2, '0')}</span>
		{kicker || 'Kicker'}
	</p>
	<p class="big font-hand font-extrabold">{big || 'Big line'}</p>
	<p class="text">{body || 'Chapter body text appears here.'}</p>

	{#if variant === 'interests' && items.length > 0}
		<ul class="pillars">
			{#each items as raw, idx (idx)}
				{@const item = parseChapterItem(raw)}
				<li class="pillar">
					<p class="pillar-title font-mono">{item.label}</p>
					{#if item.detail}
						<p class="pillar-desc">{item.detail}</p>
					{/if}
				</li>
			{/each}
		</ul>
	{/if}

	{#if variant === 'now'}
		<dl class="live font-mono">
			<div>
				<dt>Jakarta</dt>
				<dd>12:00 WIB</dd>
			</div>
			<div>
				<dt>Latest commit</dt>
				<dd>live from GitHub</dd>
			</div>
		</dl>
	{/if}

	{#if variant === 'next'}
		<div class="links font-hand font-extrabold">
			<span>Get in touch</span>
			<span>Résumé</span>
		</div>
	{/if}
</div>

<style>
	.card {
		border: 1px dashed var(--line);
		background: var(--bg);
		padding: 1.25rem;
		min-width: 0;
	}
	.tag {
		margin: 0;
		font-size: 0.7rem;
		letter-spacing: 0.2em;
		text-transform: uppercase;
		color: var(--ink-dim);
	}
	.kicker {
		display: flex;
		gap: 0.6rem;
		margin: 0.75rem 0 0;
		font-size: 0.75rem;
		text-transform: uppercase;
		letter-spacing: 0.2em;
		color: var(--accent);
	}
	.big {
		margin: 0.75rem 0 0;
		font-size: clamp(1.75rem, 4.5vw, 2.5rem);
		line-height: 0.95;
		letter-spacing: -0.02em;
		color: var(--ink);
		overflow-wrap: anywhere;
	}
	.text {
		margin: 1rem 0 0;
		max-width: 34rem;
		font-size: 0.95rem;
		line-height: 1.55;
		color: var(--ink-dim);
		overflow-wrap: anywhere;
	}
	.pillars {
		display: grid;
		gap: 0.5rem;
		margin: 1rem 0 0;
		padding: 0;
		list-style: none;
	}
	@media (min-width: 640px) {
		.pillars {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
	.pillar {
		border: 1px solid var(--line);
		padding: 0.55rem 0.75rem;
	}
	.pillar-title {
		margin: 0;
		font-size: 0.7rem;
		text-transform: uppercase;
		letter-spacing: 0.15em;
		color: var(--accent);
	}
	.pillar-desc {
		margin: 0.25rem 0 0;
		font-size: 0.8rem;
		line-height: 1.4;
		color: var(--ink-dim);
	}
	.live {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 0.75rem;
		margin: 1rem 0 0;
		border-top: 1px solid var(--line);
		padding-top: 0.75rem;
	}
	.live dt {
		font-size: 0.65rem;
		text-transform: uppercase;
		letter-spacing: 0.18em;
		color: var(--ink-dim);
	}
	.live dd {
		margin: 0.2rem 0 0;
		font-size: 0.85rem;
		color: var(--ink);
	}
	.links {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem;
		margin-top: 1rem;
	}
	.links span {
		display: inline-flex;
		align-items: center;
		border: 1px solid var(--ink);
		padding: 0.35rem 0.9rem;
		font-size: 0.85rem;
	}
</style>
