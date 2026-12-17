<script lang="ts">
	import { onMount, tick as flush } from 'svelte';
	import { parseChapterItem } from '$lib/about-story';
	import DataField from '$lib/components/DataField.svelte';
	import AsciiPortrait from '$lib/components/AsciiPortrait.svelte';
	import { loadGsap } from '$lib/motion';
	import { motionOff, motionPref } from '$lib/motion-pref.svelte';
	import { smoothScrollTo } from '$lib/smooth-scroll';
	import { useWide } from '$lib/wide.svelte';
	import { startClock, ticker } from '$lib/ticker.svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
	let chapters = $derived(data.chapters);

	const wide = useWide();

	let root: HTMLElement;
	let active = $state(0);
	let density = $state(0.4);
	let pinned = $state(false);
	let progress = $state(0);
	let triggers: { start: number }[] = [];

	const time = $derived(ticker.time);
	const commit = $derived(ticker.github);

	onMount(() => startClock());

	$effect(() => {
		const count = chapters.length;
		if (!wide.current || motionPref.off || motionOff() || !matchMedia('(pointer: fine)').matches) {
			pinned = false;
			density = 0.4;
			return;
		}
		let dead = false;
		let revert = () => {};
		loadGsap().then((m) => {
			if (!m || dead) return;
			const { gsap, ScrollTrigger } = m;
			const ctx = gsap.context(() => {
				triggers = [];
				root.querySelectorAll<HTMLElement>('[data-chapter]').forEach((el, i) => {
					const tl = gsap.timeline({
						defaults: { ease: 'power2.out' },
						scrollTrigger: {
							trigger: el,
							start: 'top top',
							end: () => `+=${Math.round(innerHeight * 0.55)}`,
							pin: true,
							scrub: 0.35,
							snap: {
								snapTo: [0, 1],
								duration: { min: 0.18, max: 0.4 },
								delay: 0.08,
								ease: 'power2.out'
							},
							invalidateOnRefresh: true,
							onToggle: (self) => {
								if (self.isActive) {
									active = i;
									density = (i + 1) / count;
								}
							}
						}
					});
					if (i > 0)
						tl.from(el.querySelector('.big'), { opacity: 0, y: 28, duration: 0.45 })
							.from(el.querySelector('.after'), { opacity: 0, y: 16, duration: 0.45 }, '-=0.25');
					tl.to({}, { duration: 0.55 });
					triggers.push(tl.scrollTrigger as { start: number });
				});
				ScrollTrigger.create({
					trigger: root,
					start: 'top top',
					end: 'bottom bottom',
					onUpdate: (self) => (progress = self.progress)
				});
			}, root);
			revert = () => ctx.revert();
			pinned = true;
			flush().then(() => !dead && ScrollTrigger.refresh());
			document.fonts?.ready.then(() => !dead && ScrollTrigger.refresh());
		});
		return () => {
			dead = true;
			revert();
			triggers = [];
			pinned = false;
		};
	});

	function go(i: number) {
		const top = triggers[i]?.start;
		if (top !== undefined) smoothScrollTo(top);
		document.getElementById(`${chapters[i].id}-heading`)?.focus({ preventScroll: true });
	}
</script>

<svelte:head>
	<title>{data.og.title}</title>
	<meta name="description" content={data.og.description} />
</svelte:head>

<div class="backdrop" aria-hidden="true"><DataField {density} /></div>

{#if wide.current}
	<AsciiPortrait />
{/if}

<main id="main-content" bind:this={root} class="story relative text-[var(--ink)]" class:pinned>
	<a href="/" class="back font-hand font-extrabold">Back</a>

	{#each chapters as c, i (c.id)}
		<section data-chapter aria-labelledby="{c.id}-heading" class="chapter">
			<div class="copy">
				{#if i === 0}
					<h1 class="font-hand text-2xl font-extrabold">About</h1>
				{/if}
				<h2 id="{c.id}-heading" tabindex="-1" class="kicker font-mono">
					<span>{String(i + 1).padStart(2, '0')}</span>
					{c.kicker}
				</h2>
				<p class="big font-hand font-extrabold">{c.big}</p>
				<div class="after">
					<p class="text">{c.text}</p>

					{#if c.variant === 'interests' && c.items && c.items.length > 0}
						<ul class="pillars">
							{#each c.items as raw, idx (`${c.id}-${idx}`)}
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

					{#if c.variant === 'now'}
						<dl class="live font-mono">
							<div>
								<dt>Jakarta</dt>
								<dd>{time} WIB</dd>
							</div>
							{#if commit}
								<div>
									<dt>Latest commit</dt>
									<dd class="commit">{commit}</dd>
								</div>
							{/if}
						</dl>
					{/if}

					{#if c.variant === 'next'}
						<div class="links font-hand font-extrabold">
							<a href="/connect">Get in touch</a>
							<a href="/cv" target="_blank" rel="noopener noreferrer">Résumé</a>
						</div>
					{/if}
				</div>
			</div>
		</section>
	{/each}

	{#if pinned}
		<nav class="rail" aria-label="Chapters" style="--p: {progress}">
			<ol>
				{#each chapters as c, i (c.id)}
					<li>
						<button
							type="button"
							class="font-mono"
							class:on={i === active}
							aria-label="Chapter {i + 1}: {c.kicker}"
							aria-current={i === active ? 'step' : undefined}
							onclick={() => go(i)}
						>
							{String(i + 1).padStart(2, '0')}
						</button>
					</li>
				{/each}
			</ol>
		</nav>
	{/if}
</main>

<style>
	.backdrop { position: fixed; inset: 0; z-index: 0; pointer-events: none; }

	.story { z-index: 1; }

	.back { position: absolute; top: 3rem; left: 2.5rem; z-index: 20; display: inline-flex; align-items: center; min-height: 2.75rem; }

	.chapter {
		display: flex; align-items: center; min-height: 100dvh;
		padding: 5rem 2.25rem 4rem;
	}

	.copy {
		position: relative; width: 100%; max-width: 44rem; margin-inline: auto; padding: 2rem;
		background: radial-gradient(closest-side, color-mix(in srgb, var(--bg) 85%, transparent) 85%, transparent);
	}

	.kicker {
		display: flex; gap: 0.75rem; margin-top: 1rem; font-size: 0.75rem; font-weight: 400;
		text-transform: uppercase; letter-spacing: 0.2em; color: var(--accent);
	}
	.kicker:focus-visible { outline: 2px solid var(--accent); outline-offset: 4px; }

	.big {
		margin-top: 1rem; font-size: clamp(2.5rem, 11vw, 4.5rem); line-height: 0.95; letter-spacing: -0.02em;
	}

	.text { margin-top: 1.5rem; max-width: 34rem; font-size: 1.125rem; color: var(--ink-dim); }

	.pillars {
		display: grid; gap: 0.65rem; margin-top: 1.25rem; max-width: 44rem; list-style: none; padding: 0;
	}
	@media (min-width: 640px) {
		.pillars { grid-template-columns: repeat(2, minmax(0, 1fr)); }
	}
	.pillar {
		border: 1px solid var(--line); padding: 0.65rem 0.85rem;
		background: color-mix(in srgb, var(--bg) 82%, transparent);
	}
	.pillar-title {
		font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.16em; color: var(--accent);
	}
	.pillar-desc {
		margin-top: 0.3rem; font-size: 0.875rem; line-height: 1.45; color: var(--ink-dim);
	}

	.live {
		display: grid; gap: 1rem; margin-top: 2rem; max-width: 34rem;
		border-top: 1px solid var(--line); padding-top: 1rem;
	}
	.live dt { font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.2em; color: var(--ink-dim); }
	.live dd { margin-top: 0.25rem; font-size: 1rem; color: var(--ink); }

	.links { display: flex; flex-wrap: wrap; gap: 1rem; margin-top: 2rem; }
	.links a {
		display: inline-flex; align-items: center; min-height: 2.75rem;
		border: 1px solid var(--ink); padding: 0.5rem 1.1rem;
		transition: background-color 0.2s ease, color 0.2s ease;
	}
	.links a:hover { background: var(--ink); color: var(--bg); }

	:where(a, button):focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }

	@media (min-width: 1024px) and (min-height: 640px) {
		.chapter { height: 100dvh; min-height: 0; padding-right: 5rem; }
		.big { font-size: clamp(3.5rem, 10vw, 8rem); }
		.copy { max-width: 56rem; margin: 0 auto 0 4rem; }
	}
	@media not all and (min-width: 1024px) and (min-height: 640px) {
		.chapter:last-of-type { padding-bottom: max(7.5rem, env(safe-area-inset-bottom)); }
	}

	.rail {
		position: fixed; top: 50%; right: 3rem; z-index: 15; transform: translateY(-50%);
	}
	.rail::before, .rail::after {
		content: ''; position: absolute; top: 0; bottom: 0; right: 0.45rem; width: 1px; background: var(--line);
	}
	.rail::after {
		background: var(--accent); transform-origin: top; transform: scaleY(var(--p, 0));
	}
	.rail ol { position: relative; z-index: 1; display: flex; flex-direction: column; gap: 1.25rem; list-style: none; margin: 0; padding: 0; }
	.rail button {
		display: flex; align-items: center; min-height: 2.75rem; padding: 0.25rem 0.75rem 0.25rem 0.5rem; background: var(--bg);
		font-size: 0.75rem; letter-spacing: 0.15em; color: var(--ink-dim);
		transition: color 0.2s ease;
	}
	.rail button:hover, .rail button.on { color: var(--accent); }
</style>
