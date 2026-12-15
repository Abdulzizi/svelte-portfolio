<script lang="ts">
	import { onMount } from 'svelte';
	import { motionOff } from '$lib/motion-pref.svelte';
	import { loadGsap } from '$lib/motion';

	const RAMP = ' .\'`^",:;Il!i><~+_-?][}{1)(|\\/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$';
	const SRC = '/portrait.webp';
	const ASPECT = 373 / 669;
	const CELL = 4;
	const CHAR_ASPECT = 0.55;
	const MAX_PARTS = 5000;

	let box: HTMLDivElement;
	let canvas: HTMLCanvasElement;
	let glow: HTMLCanvasElement;

	const load = () =>
		new Promise<HTMLImageElement>((res, rej) => {
			const img = new Image();
			img.onload = () => res(img);
			img.onerror = rej;
			img.src = SRC;
		});

	const blur = (src: Float32Array, w: number, h: number, r: number) => {
		const tmp = new Float32Array(src.length);
		const out = new Float32Array(src.length);
		const n = 2 * r + 1;
		for (let y = 0; y < h; y++) {
			let sum = 0;
			for (let x = -r; x <= r; x++) sum += src[y * w + Math.min(w - 1, Math.max(0, x))];
			for (let x = 0; x < w; x++) {
				tmp[y * w + x] = sum / n;
				sum += src[y * w + Math.min(w - 1, x + r + 1)] - src[y * w + Math.max(0, x - r)];
			}
		}
		for (let x = 0; x < w; x++) {
			let sum = 0;
			for (let y = -r; y <= r; y++) sum += tmp[Math.min(h - 1, Math.max(0, y)) * w + x];
			for (let y = 0; y < h; y++) {
				out[y * w + x] = sum / n;
				sum += tmp[Math.min(h - 1, y + r + 1) * w + x] - tmp[Math.max(0, y - r) * w + x];
			}
		}
		return out;
	};

	const prepare = (img: HTMLImageElement, w: number, h: number, light: boolean) => {
		const c = document.createElement('canvas');
		c.width = w;
		c.height = h;
		const ctx = c.getContext('2d', { willReadFrequently: true })!;
		ctx.imageSmoothingQuality = 'high';
		ctx.drawImage(img, 0, 0, w, h);
		const img2 = ctx.getImageData(0, 0, w, h);
		const d = img2.data;
		const n = w * h;
		const lum = new Float32Array(n);
		const solid = new Uint8Array(n);
		const hist = new Uint32Array(256);
		let count = 0;
		for (let i = 0; i < n; i++) {
			const o = i * 4;
			lum[i] = 0.299 * d[o] + 0.587 * d[o + 1] + 0.114 * d[o + 2];
			if (d[o + 3] >= 128) {
				solid[i] = 1;
				hist[Math.min(255, lum[i] | 0)]++;
				count++;
			}
		}
		let lo = 0;
		let hi = 255;
		for (let a = 0, i = 0; i < 256; i++) {
			a += hist[i];
			if (a >= count * 0.01) {
				lo = i;
				break;
			}
		}
		for (let a = 0, i = 255; i >= 0; i--) {
			a += hist[i];
			if (a >= count * 0.01) {
				hi = i;
				break;
			}
		}
		const span = Math.max(1, hi - lo);
		const base = new Float32Array(n);
		for (let i = 0; i < n; i++) {
			const t = Math.min(1, Math.max(0, (lum[i] - lo) / span));
			base[i] = Math.sqrt(t);
		}
		const fine = blur(base, w, h, Math.max(2, Math.round(w / 90)));
		const soft = blur(base, w, h, Math.max(6, Math.round(w / 14)));
		const bg = light ? 255 : 0;
		for (let i = 0; i < n; i++) {
			const o = i * 4;
			let v = bg;
			if (solid[i]) {
				const t = base[i] + 1.8 * (base[i] - fine[i]) + 0.9 * (base[i] - soft[i]);
				v = Math.round(255 * (0.1 + 0.9 * Math.pow(Math.min(1, Math.max(0, t)), 1.7)));
				if (!light) v = Math.max(v, 10);
				if (light) v = Math.min(v, 245);
			}
			d[o] = d[o + 1] = d[o + 2] = v;
			d[o + 3] = solid[i] ? 255 : 0;
		}
		ctx.putImageData(img2, 0, 0);
		return c;
	};

	onMount(() => {
		let mo: MutationObserver | undefined;
		let dead = false;
		let run = 0;
		let raf = 0;
		let idle = 0;
		let px = 0;
		let py = 0;
		let asciify: typeof import('asciify-engine').asciify;
		let img: HTMLImageElement;
		let gsap: NonNullable<Awaited<ReturnType<typeof loadGsap>>>['gsap'] | undefined;
		let tl: ReturnType<NonNullable<typeof gsap>['to']> | undefined;
		let entered = false;

		const assemble = (gs: NonNullable<typeof gsap>, cols: number, rows: number) => {
			const W = canvas.width;
			const H = canvas.height;
			const ctx = canvas.getContext('2d');
			if (!ctx || !W || !H || !cols || !rows) return;
			const src = document.createElement('canvas');
			src.width = W;
			src.height = H;
			const sctx = src.getContext('2d', { willReadFrequently: true })!;
			sctx.drawImage(canvas, 0, 0);
			const cw = W / cols;
			const ch = H / rows;
			const data = sctx.getImageData(0, 0, W, H).data;
			const lit = new Uint8Array(cols * rows);
			let count = 0;
			for (let y = 0; y < H; y++) {
				const r = Math.min(rows - 1, Math.floor(y / ch)) * cols;
				for (let x = 0; x < W; x++) {
					if (!data[(y * W + x) * 4 + 3]) continue;
					const i = r + Math.min(cols - 1, Math.floor(x / cw));
					if (!lit[i]) count++;
					lit[i] = 1;
				}
			}
			const span = Math.max(1, Math.ceil(count / MAX_PARTS));
			const cap = rows * Math.ceil(cols / span);
			const px0 = new Float32Array(cap);
			const py0 = new Float32Array(cap);
			const pw = new Float32Array(cap);
			const pd = new Float32Array(cap);
			const pox = new Float32Array(cap);
			const poy = new Float32Array(cap);
			const psw = new Float32Array(cap);
			const far = Math.max(W, H);
			const hw = W / 2;
			const hh = H / 2;
			const maxR = Math.hypot(hw, hh);
			let np = 0;
			for (let r = 0; r < rows; r++) {
				for (let c = 0; c < cols; c += span) {
					const n = Math.min(span, cols - c);
					if (!lit.subarray(r * cols + c, r * cols + c + n).some(Boolean)) continue;
					const x = c * cw;
					const y = r * ch;
					const ang = Math.random() * Math.PI * 2;
					const dist = far * (0.3 + 0.7 * Math.random());
					px0[np] = x;
					py0[np] = y;
					pw[np] = n * cw;
					pd[np] = (Math.hypot(x - hw, y - hh) / maxR) * 0.4 + 0.2 * Math.random();
					pox[np] = Math.cos(ang) * dist;
					poy[np] = Math.sin(ang) * dist;
					psw[np] = (Math.random() - 0.5) * 1.4;
					np++;
				}
			}
			const ease = gs.parseEase('power3.out');
			const state = { p: 0 };
			const draw = () => {
				ctx.clearRect(0, 0, W, H);
				const p = state.p;
				for (let i = 0; i < np; i++) {
					const t = (p - pd[i]) / 0.4;
					if (t <= 0) continue;
					const k = t >= 1 ? 0 : 1 - ease(t);
					const f = Math.min(1, t / 0.3);
					const a = pw[i];
					let ox = pox[i] * k;
					let oy = poy[i] * k;
					if (k > 0) {
						const th = psw[i] * k;
						const cs = Math.cos(th);
						const sn = Math.sin(th);
						const rx = ox * cs - oy * sn;
						oy = ox * sn + oy * cs;
						ox = rx;
					}
					const dx = px0[i] + ox;
					const dy = py0[i] + oy;
					if (dx > W || dx + a < 0 || dy > H || dy + ch < 0) continue;
					ctx.globalAlpha = f * f * (3 - 2 * f);
					ctx.drawImage(src, px0[i], py0[i], a, ch, dx, dy, a, ch);
				}
				ctx.globalAlpha = 1;
			};
			const done = () => {
				ctx.globalAlpha = 1;
				ctx.clearRect(0, 0, W, H);
				ctx.drawImage(src, 0, 0);
				glow.style.opacity = '1';
			};
			glow.style.opacity = '0';
			draw();
			tl = gs.to(state, { p: 1, duration: 2, ease: 'none', onUpdate: draw, onComplete: done });
		};

		const hideReveal = () => {
			box.style.setProperty('--mx', '-9999px');
			box.style.setProperty('--my', '-9999px');
		};

		const move = (e: PointerEvent) => {
			px = e.clientX;
			py = e.clientY;
			if (raf) return;
			raf = requestAnimationFrame(() => {
				raf = 0;
				const r = box.getBoundingClientRect();
				const near = px > r.left - 300 && px < r.right + 300 && py > r.top - 300 && py < r.bottom + 300;
				if (!near) return hideReveal();
				box.style.setProperty('--mx', `${px - r.left}px`);
				box.style.setProperty('--my', `${py - r.top}px`);
			});
		};

		const render = async () => {
			const id = ++run;
			const style = getComputedStyle(document.documentElement);
			const light = document.documentElement.dataset.theme === 'light';
			const still = motionOff();
			const h = Math.round(box.clientHeight);
			const w = Math.round(h * ASPECT);
			if (!h) return;
			tl?.kill();
			tl = undefined;
			window.removeEventListener('pointermove', move);
			hideReveal();
			glow.style.opacity = '0';
			try {
				const stop = await asciify(prepare(img, w, h, light), canvas, {
					fontSize: CELL,
					options: {
						colorMode: 'accent',
						accentColor: style.getPropertyValue('--ink').trim(),
						invert: light,
						charset: RAMP,
						charSpacing: 1,
						charAspect: CHAR_ASPECT,
						hoverStrength: 0
					}
				});
				stop();
				if (dead || id !== run) return;
				if (still) {
					entered = true;
					return;
				}
				glow.width = canvas.width;
				glow.height = canvas.height;
				const g = glow.getContext('2d')!;
				g.clearRect(0, 0, glow.width, glow.height);
				g.drawImage(canvas, 0, 0);
				g.globalCompositeOperation = 'source-in';
				g.fillStyle = style.getPropertyValue('--accent').trim() || '#7dffb0';
				g.fillRect(0, 0, glow.width, glow.height);
				g.globalCompositeOperation = 'source-over';
				glow.style.opacity = '1';
				window.addEventListener('pointermove', move, { passive: true });
				if (!entered && gsap) assemble(gsap, Math.floor(w / CELL), Math.floor(h / (CELL / CHAR_ASPECT)));
				entered = true;
			} catch {
				canvas.style.display = 'none';
			}
		};

		const later = (fn: () => void) => {
			if (typeof requestIdleCallback === 'function') idle = requestIdleCallback(fn, { timeout: 600 });
			else idle = setTimeout(fn, 150) as unknown as number;
		};

		Promise.all([import('asciify-engine'), load(), loadGsap()])
			.then(([mod, loaded, motion]) => {
				if (dead) return;
				asciify = mod.asciify;
				gsap = motion?.gsap;
				img = loaded;
				later(render);
				mo = new MutationObserver(render);
				mo.observe(document.documentElement, {
					attributes: true,
					attributeFilter: ['data-theme', 'data-motion']
				});
			})
			.catch(() => {
				canvas.style.display = 'none';
			});

		return () => {
			dead = true;
			tl?.kill();
			mo?.disconnect();
			window.removeEventListener('pointermove', move);
			cancelAnimationFrame(raf);
			if (typeof cancelIdleCallback === 'function') cancelIdleCallback(idle);
			else clearTimeout(idle);
		};
	});
</script>

<div bind:this={box} class="portrait" role="img" aria-label="Portrait of Abdul Jawad Azizi">
	<canvas bind:this={canvas} aria-hidden="true"></canvas>
	<canvas bind:this={glow} class="glow" aria-hidden="true"></canvas>
</div>

<style>
	.portrait {
		position: fixed; top: 50%; right: 8rem; z-index: 1; transform: translateY(-50%);
		height: 78dvh; aspect-ratio: 373 / 669; pointer-events: none;
		-webkit-mask-image: linear-gradient(to bottom, #000 68%, transparent 100%), linear-gradient(to right, transparent 0%, #000 14%, #000 86%, transparent 100%);
		-webkit-mask-composite: source-in;
		mask-image: linear-gradient(to bottom, #000 68%, transparent 100%), linear-gradient(to right, transparent 0%, #000 14%, #000 86%, transparent 100%);
		mask-composite: intersect;
	}
	.portrait canvas { display: block; height: 100%; width: 100%; background: transparent; }
	.portrait .glow {
		position: absolute; inset: 0; opacity: 0;
		-webkit-mask-image: radial-gradient(circle 110px at var(--mx, -9999px) var(--my, -9999px), #000 0%, transparent 100%);
		mask-image: radial-gradient(circle 110px at var(--mx, -9999px) var(--my, -9999px), #000 0%, transparent 100%);
	}
</style>
