<script lang="ts">
	import { page } from '$app/state';
	import { motionPref, motionOff } from '$lib/motion-pref.svelte';

	let fine = $state(false);
	let hover = $state(false);
	let seen = $state(false);
	let pressed = $state(false);
	let refract = $state(false);
	let ring: HTMLDivElement | undefined = $state();
	let dot: HTMLDivElement | undefined = $state();

	const stops = [255, 193, 155, 136, 129, 128, 127, 120, 101, 63, 1];
	const gradient = (id: string, horizontal: boolean) =>
		`<linearGradient id='${id}' x2='${horizontal ? 1 : 0}' y2='${horizontal ? 0 : 1}'>` +
		stops
			.map(
				(v, i) =>
					`<stop offset='${i / 10}' stop-color='rgb(${horizontal ? `${v},0,0` : `0,${v},0`})'/>`
			)
			.join('') +
		`</linearGradient>`;
	const lensMap =
		'data:image/svg+xml,' +
		encodeURIComponent(
			`<svg xmlns='http://www.w3.org/2000/svg' width='256' height='256' viewBox='0 0 1 1' preserveAspectRatio='none'><defs>${gradient('x', true)}${gradient('y', false)}</defs><rect width='1' height='1' fill='#000'/><rect width='1' height='1' fill='url(#x)'/><rect width='1' height='1' fill='url(#y)' style='mix-blend-mode:screen'/></svg>`
		);

	const active = $derived(
		fine && !page.url.pathname.startsWith('/admin') && !(motionPref.off || motionOff())
	);

	$effect(() => {
		fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
		refract = /Chrome\//.test(navigator.userAgent);
	});

	$effect(() => {
		if (!active || !seen) return;
		document.documentElement.setAttribute('data-custom-cursor', '');
		return () => document.documentElement.removeAttribute('data-custom-cursor');
	});

	$effect(() => {
		if (!active || !ring) return;
		const el = ring;
		let tx = 0;
		let ty = 0;
		let x = 0;
		let y = 0;
		let raf = 0;
		let last = 0;
		let first = true;

		const frame = (now: number) => {
			const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
			last = now;
			const k = 1 - Math.exp(-24 * dt);
			x += (tx - x) * k;
			y += (ty - y) * k;
			const dx = tx - x;
			const dy = ty - y;
			if (Math.abs(dx) < 0.05 && Math.abs(dy) < 0.05) {
				x = tx;
				y = ty;
				last = 0;
				el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
				raf = 0;
				return;
			}
			const s = Math.min(Math.hypot(dx, dy) / 160, 0.22);
			const a = Math.atan2(dy, dx);
			el.style.transform = `translate3d(${x}px, ${y}px, 0) rotate(${a}rad) scale(${1 + s}, ${1 - s * 0.55}) rotate(${-a}rad)`;
			raf = requestAnimationFrame(frame);
		};
		const start = () => {
			if (!raf) {
				last = 0;
				raf = requestAnimationFrame(frame);
			}
		};
		const stop = () => {
			cancelAnimationFrame(raf);
			raf = 0;
			last = 0;
		};
		const move = (e: PointerEvent) => {
			if (e.pointerType !== 'mouse') return;
			tx = e.clientX;
			ty = e.clientY;
			if (dot) dot.style.transform = `translate3d(${tx}px, ${ty}px, 0)`;
			if (first) {
				x = tx;
				y = ty;
				first = false;
			}
			seen = true;
			hover =
				e.target instanceof Element &&
				!!e.target.closest('a[href], button:not(:disabled), [role="button"], summary, label');
			start();
		};
		const leave = () => {
			seen = false;
			pressed = false;
			hover = false;
			first = true;
			stop();
		};
		const down = (e: PointerEvent) => {
			if (e.pointerType === 'mouse') pressed = true;
		};
		const up = () => (pressed = false);
		const visibility = () => (document.hidden ? leave() : undefined);

		addEventListener('pointermove', move, { passive: true });
		addEventListener('pointerdown', down, { passive: true });
		addEventListener('pointerup', up, { passive: true });
		document.documentElement.addEventListener('mouseleave', leave);
		document.addEventListener('visibilitychange', visibility);
		return () => {
			stop();
			seen = false;
			pressed = false;
			hover = false;
			removeEventListener('pointermove', move);
			removeEventListener('pointerdown', down);
			removeEventListener('pointerup', up);
			document.documentElement.removeEventListener('mouseleave', leave);
			document.removeEventListener('visibilitychange', visibility);
		};
	});
</script>

{#if active}
	<svg width="0" height="0" aria-hidden="true" style="position:absolute">
		<filter
			id="lens"
			x="0"
			y="0"
			width="1"
			height="1"
			filterUnits="objectBoundingBox"
			primitiveUnits="objectBoundingBox"
			color-interpolation-filters="sRGB"
		>
			<feImage
				href={lensMap}
				result="map"
				x="0"
				y="0"
				width="100%"
				height="100%"
				preserveAspectRatio="none"
			/>
			<feDisplacementMap
				in="SourceGraphic"
				in2="map"
				scale="0.9"
				xChannelSelector="R"
				yChannelSelector="G"
			/>
		</filter>
	</svg>
	<div
		class="cursor"
		class:seen
		class:hover
		class:pressed
		class:refract
		aria-hidden="true"
		bind:this={ring}
	>
		<span class="ring">
			<span class="glass"></span>
			<span class="rim"></span>
			<span class="arc"></span>
		</span>
	</div>
	<div class="dot" class:seen class:hover class:pressed aria-hidden="true" bind:this={dot}></div>
{/if}

<style>
	.dot {
		position: fixed;
		top: 0;
		left: 0;
		z-index: 66;
		width: 5px;
		height: 5px;
		margin: -2.5px 0 0 -2.5px;
		border-radius: 50%;
		background: var(--accent);
		pointer-events: none;
		opacity: 0;
		will-change: transform;
		transition: opacity 0.18s ease;
	}

	.dot.seen {
		opacity: 0.9;
	}

	.dot.seen.hover {
		opacity: 0.45;
	}

	.cursor {
		position: fixed;
		top: 0;
		left: 0;
		z-index: 65;
		pointer-events: none;
		opacity: 0;
		transition: opacity 0.2s ease;
		will-change: transform;
	}

	.cursor.seen {
		opacity: 1;
	}

	.ring {
		position: absolute;
		top: 0;
		left: 0;
		display: grid;
		place-items: center;
		width: 34px;
		height: 34px;
		margin: -17px 0 0 -17px;
		border-radius: 50%;
		box-shadow: 0 8px 24px rgba(0, 0, 0, 0.28);
		transition: transform 0.24s cubic-bezier(0.22, 1, 0.36, 1);
	}

	.glass,
	.rim,
	.arc {
		position: absolute;
		inset: 0;
		border-radius: 50%;
		pointer-events: none;
	}

	.glass {
		background:
			radial-gradient(ellipse 30% 18% at 78% 86%, rgba(255, 255, 255, 0.28), transparent 100%),
			rgba(255, 255, 255, 0.03);
		-webkit-backdrop-filter: blur(2.5px) saturate(1.4);
		backdrop-filter: blur(2.5px) saturate(1.4);
		box-shadow:
			inset 0 1px 1px rgba(255, 255, 255, 0.7),
			inset 0 -2px 3px rgba(255, 255, 255, 0.2),
			inset 0 0 0 1px rgba(255, 255, 255, 0.05);
	}

	.refract .glass {
		-webkit-backdrop-filter: url(#lens) blur(2.5px) saturate(1.25) brightness(1.05);
		backdrop-filter: url(#lens) blur(2.5px) saturate(1.25) brightness(1.05);
	}

	.rim {
		padding: 1px;
		background: linear-gradient(
			135deg,
			rgba(255, 255, 255, 0.9),
			rgba(255, 255, 255, 0.12) 30%,
			rgba(255, 255, 255, 0.12) 70%,
			rgba(255, 255, 255, 0.9)
		);
		-webkit-mask:
			linear-gradient(#000 0 0) content-box,
			linear-gradient(#000 0 0);
		-webkit-mask-composite: xor;
		mask:
			linear-gradient(#000 0 0) content-box,
			linear-gradient(#000 0 0);
		mask-composite: exclude;
	}

	.arc {
		inset: 3px;
		border-top: 1px solid rgba(255, 255, 255, 0.95);
		-webkit-mask-image: radial-gradient(ellipse 42% 32% at 50% 0, #000 40%, transparent 100%);
		mask-image: radial-gradient(ellipse 42% 32% at 50% 0, #000 40%, transparent 100%);
	}

	:global(html[data-theme='light']) .ring {
		box-shadow: 0 8px 24px rgba(0, 0, 0, 0.4);
	}

	:global(html[data-theme='light']) .rim {
		background: linear-gradient(
			135deg,
			rgba(255, 255, 255, 0.85),
			rgba(0, 0, 0, 0.16) 30%,
			rgba(0, 0, 0, 0.16) 70%,
			rgba(255, 255, 255, 0.85)
		);
	}

	.hover .ring {
		transform: scale(1.45);
	}

	.pressed .ring {
		transform: scale(0.84);
	}

	.hover.pressed .ring {
		transform: scale(1.25);
	}

	.hover .glass {
		-webkit-backdrop-filter: blur(1px) saturate(1.7);
		backdrop-filter: blur(1px) saturate(1.7);
	}

	.refract.hover .glass {
		-webkit-backdrop-filter: url(#lens) blur(1px) saturate(1.5) brightness(1.08);
		backdrop-filter: url(#lens) blur(1px) saturate(1.5) brightness(1.08);
	}

	:global(html[data-custom-cursor]),
	:global(html[data-custom-cursor] *) {
		cursor: none !important;
	}

	:global(html[data-custom-cursor] input),
	:global(html[data-custom-cursor] textarea),
	:global(html[data-custom-cursor] select),
	:global(html[data-custom-cursor] [contenteditable]:not([contenteditable='false'])) {
		cursor: text !important;
	}
</style>
