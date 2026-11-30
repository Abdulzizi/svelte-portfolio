import { motionOff } from '$lib/motion-pref.svelte';

type Scroller = { stop: () => void; start: () => void };
let current: Scroller | null = null;

export function lockScroll(on: boolean) {
	document.documentElement.style.overflow = on ? 'hidden' : '';
	if (on) current?.stop();
	else current?.start();
}

export function startSmoothScroll(): () => void {
	if (motionOff() || matchMedia('(pointer: coarse)').matches) return () => {};
	let stop = () => {};
	let dead = false;
	import('lenis').then(({ default: Lenis }) => {
		if (dead) return;
		const lenis = new Lenis({ autoRaf: true, allowNestedScroll: true });
		current = lenis;
		stop = () => {
			current = null;
			lenis.destroy();
		};
	});
	return () => {
		dead = true;
		stop();
	};
}
