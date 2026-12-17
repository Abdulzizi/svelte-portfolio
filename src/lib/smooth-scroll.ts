import type Lenis from 'lenis';
import { motionOff } from '$lib/motion-pref.svelte';

type Gsap = typeof import('gsap').gsap;
type ScrollTriggerPlugin = typeof import('gsap/ScrollTrigger').ScrollTrigger;

let current: Lenis | null = null;
let gsapRef: { gsap: Gsap; ScrollTrigger: ScrollTriggerPlugin } | null = null;
let detachGsap: (() => void) | null = null;
let localRaf = 0;

function stopLocalRaf() {
	if (localRaf) {
		cancelAnimationFrame(localRaf);
		localRaf = 0;
	}
}

function bindLenis() {
	if (!current) return;
	if (gsapRef) {
		stopLocalRaf();
		detachGsap?.();
		const { gsap, ScrollTrigger } = gsapRef;
		const lenis = current;
		const unsubScroll = lenis.on('scroll', ScrollTrigger.update);
		const tick = (time: number) => lenis.raf(time * 1000);
		gsap.ticker.add(tick);
		gsap.ticker.lagSmoothing(0);
		detachGsap = () => {
			unsubScroll();
			gsap.ticker.remove(tick);
		};
		return;
	}
	if (!localRaf) {
		const loop = (time: number) => {
			if (!current || gsapRef) {
				localRaf = 0;
				return;
			}
			current.raf(time);
			localRaf = requestAnimationFrame(loop);
		};
		localRaf = requestAnimationFrame(loop);
	}
}

export function attachGsapScroll(gsap: Gsap, ScrollTrigger: ScrollTriggerPlugin) {
	gsapRef = { gsap, ScrollTrigger };
	if (current) bindLenis();
}

export function smoothScrollTo(top: number) {
	if (current) {
		current.scrollTo(top, { duration: 1 });
	} else {
		window.scrollTo({ top, behavior: motionOff() ? 'auto' : 'smooth' });
	}
}

export function lockScroll(on: boolean) {
	document.documentElement.style.overflow = on ? 'hidden' : '';
	if (on) current?.stop();
	else current?.start();
}

export function resetScroll() {
	if (current) {
		current.scrollTo(0, { immediate: true, force: true });
	} else {
		window.scrollTo(0, 0);
	}
}

export function startSmoothScroll(): () => void {
	if (motionOff() || matchMedia('(pointer: coarse)').matches) return () => {};
	let stop = () => {};
	let dead = false;
	import('lenis').then(({ default: LenisCtor }) => {
		if (dead) return;
		const lenis = new LenisCtor({ autoRaf: false, allowNestedScroll: true, lerp: 0.14 });
		current = lenis;
		bindLenis();
		stop = () => {
			stopLocalRaf();
			detachGsap?.();
			detachGsap = null;
			current = null;
			lenis.destroy();
		};
	});
	return () => {
		dead = true;
		stop();
	};
}
