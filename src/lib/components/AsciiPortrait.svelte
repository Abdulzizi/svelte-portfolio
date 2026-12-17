<script lang="ts">
	import { onMount } from 'svelte';
	import { motionOff } from '$lib/motion-pref.svelte';
	import { loadGsap } from '$lib/motion';

	const RAMP = ' .\'`^",:;Il!i><~+_-?][}{1)(|\\/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$';
	const SRC = '/portrait.webp';
	const LOGO_SRC = '/logo-mark.svg';
	const ASPECT = 373 / 669;
	const LOGO_ASPECT = 592 / 568;
	const CELL = 4;
	const CHAR_ASPECT = 0.55;
	const MAX_PARTS = 2200;
	const LOGO_MAX_PARTS = 1000;
	const LOGO_BLEED = 0.85;
	const ORB_CX = 480 / 592;
	const ORB_CY = 112 / 568;
	const ORB_R = 112 / 592;

	let stage: HTMLDivElement;
	let box: HTMLDivElement;
	let backdrop: HTMLDivElement;
	let canvas: HTMLCanvasElement;
	let glow: HTMLCanvasElement;
	let logoBox: HTMLDivElement;
	let logoCanvas: HTMLCanvasElement;
	let logoGlow: HTMLCanvasElement;
	let ready = $state(false);

	const load = (src: string) =>
		new Promise<HTMLImageElement>((res, rej) => {
			const img = new Image();
			img.onload = () => res(img);
			img.onerror = rej;
			img.src = src;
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

	const prepareLogo = (img: HTMLImageElement, w: number, h: number, light: boolean) => {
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
		const bg = light ? 255 : 0;
		for (let i = 0; i < n; i++) {
			const o = i * 4;
			let v = bg;
			if (solid[i]) {
				const t = Math.min(1, Math.max(0, (lum[i] - lo) / span));
				const tone = 0.28 + 0.68 * Math.pow(t, 1.15);
				v = Math.round(255 * (light ? 1 - tone : tone));
			}
			d[o] = d[o + 1] = d[o + 2] = v;
			d[o + 3] = solid[i] ? 255 : 0;
		}
		ctx.putImageData(img2, 0, 0);
		return c;
	};

	onMount(() => {
		let mo: MutationObserver | undefined;
		let ro: ResizeObserver | undefined;
		let resizeTimer: ReturnType<typeof setTimeout> | undefined;
		let dead = false;
		let run = 0;
		let raf = 0;
		let idle = 0;
		let lastH = 0;
		let px = 0;
		let py = 0;
		let asciify: typeof import('asciify-engine').asciify;
		let img: HTMLImageElement;
		let logoImg: HTMLImageElement | null = null;
		let gsap: NonNullable<Awaited<ReturnType<typeof loadGsap>>>['gsap'] | undefined;
		let tls: ReturnType<NonNullable<typeof gsap>['to']>[] = [];
		let entered = false;
		let boxRect: DOMRect | null = null;
		let logoRect: DOMRect | null = null;

		const updateRects = () => {
			boxRect = box?.getBoundingClientRect() ?? null;
			logoRect = logoBox?.getBoundingClientRect() ?? null;
		};

		const assemble = (
			targetCanvas: HTMLCanvasElement,
			targetGlow: HTMLCanvasElement,
			gs: NonNullable<typeof gsap>,
			cols: number,
			rows: number,
			maxParts: number,
			delay = 0,
			onProgress?: (p: number) => void,
			srcCanvas: HTMLCanvasElement = targetCanvas,
			padX = 0,
			padY = 0
		) => {
			const W = srcCanvas.width;
			const H = srcCanvas.height;
			const CW = targetCanvas.width;
			const CH = targetCanvas.height;
			const ctx = targetCanvas.getContext('2d');
			if (!ctx || !W || !H || !CW || !CH || !cols || !rows) return;
			let src: HTMLCanvasElement;
			if (srcCanvas === targetCanvas) {
				src = document.createElement('canvas');
				src.width = W;
				src.height = H;
				src.getContext('2d', { willReadFrequently: true })!.drawImage(targetCanvas, 0, 0);
			} else {
				src = srcCanvas;
			}
			const sctx = src.getContext('2d', { willReadFrequently: true })!;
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
			const span = Math.max(1, Math.ceil(count / maxParts));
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
			const padded = padX > 0 || padY > 0;
			let np = 0;
			for (let r = 0; r < rows; r++) {
				for (let c = 0; c < cols; c += span) {
					const n = Math.min(span, cols - c);
					if (!lit.subarray(r * cols + c, r * cols + c + n).some(Boolean)) continue;
					const x = c * cw;
					const y = r * ch;
					const ang = Math.random() * Math.PI * 2;
					const dist = padded ? far * (0.25 + 0.55 * Math.random()) : far * (0.3 + 0.7 * Math.random());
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
				ctx.clearRect(0, 0, CW, CH);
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
					const dx = padX + px0[i] + ox;
					const dy = padY + py0[i] + oy;
					if (dx > CW || dx + a < 0 || dy > CH || dy + ch < 0) continue;
					ctx.globalAlpha = f * f * (3 - 2 * f);
					ctx.drawImage(src, px0[i], py0[i], a, ch, dx, dy, a, ch);
				}
				ctx.globalAlpha = 1;
				onProgress?.(p);
			};
			const done = () => {
				ctx.globalAlpha = 1;
				ctx.clearRect(0, 0, CW, CH);
				ctx.drawImage(src, padX, padY);
				targetGlow.style.opacity = '1';
				onProgress?.(1);
			};
			targetGlow.style.opacity = '0';
			draw();
			return gs.to(state, { p: 1, duration: 1.35, delay, ease: 'none', onUpdate: draw, onComplete: done });
		};

		const hideReveal = () => {
			box.style.setProperty('--mx', '-9999px');
			box.style.setProperty('--my', '-9999px');
			logoBox.style.setProperty('--mx', '-9999px');
			logoBox.style.setProperty('--my', '-9999px');
		};

		const setReveal = (el: HTMLElement, r: DOMRect | null, x: number, y: number) => {
			if (!r) return;
			const near = x > r.left - 300 && x < r.right + 300 && y > r.top - 300 && y < r.bottom + 300;
			if (!near) {
				el.style.setProperty('--mx', '-9999px');
				el.style.setProperty('--my', '-9999px');
				return;
			}
			el.style.setProperty('--mx', `${x - r.left}px`);
			el.style.setProperty('--my', `${y - r.top}px`);
		};

		const move = (e: PointerEvent) => {
			px = e.clientX;
			py = e.clientY;
			if (raf) return;
			raf = requestAnimationFrame(() => {
				raf = 0;
				setReveal(box, boxRect, px, py);
				setReveal(logoBox, logoRect, px, py);
			});
		};

		const makeGlow = (srcCanvas: HTMLCanvasElement, dstCanvas: HTMLCanvasElement, accent: string) => {
			dstCanvas.width = srcCanvas.width;
			dstCanvas.height = srcCanvas.height;
			const g = dstCanvas.getContext('2d')!;
			g.clearRect(0, 0, dstCanvas.width, dstCanvas.height);
			g.drawImage(srcCanvas, 0, 0);
			g.globalCompositeOperation = 'source-in';
			g.fillStyle = accent;
			g.fillRect(0, 0, dstCanvas.width, dstCanvas.height);
			g.globalCompositeOperation = 'source-over';
			dstCanvas.style.opacity = '1';
		};

		const render = async () => {
			const id = ++run;
			const style = getComputedStyle(document.documentElement);
			const light = document.documentElement.dataset.theme === 'light';
			const still = motionOff();
			const h = Math.round(stage.clientHeight);
			const w = Math.round(h * ASPECT);
			if (!h) return;
			lastH = h;
			clearTimeout(resizeTimer);
			tls.forEach((t) => t.kill());
			tls = [];
			window.removeEventListener('pointermove', move);
			hideReveal();
			glow.style.opacity = '0';
			logoGlow.style.opacity = '0';
			const inkColor = style.getPropertyValue('--ink').trim();
			const dimColor = style.getPropertyValue('--ink-dim').trim() || inkColor;
			const accentColor = style.getPropertyValue('--accent').trim() || '#4ade80';
			try {
				const stop = await asciify(prepare(img, w, h, light), canvas, {
					fontSize: CELL,
					options: {
						colorMode: 'accent',
						accentColor: inkColor,
						invert: light,
						charset: RAMP,
						charSpacing: 1,
						charAspect: CHAR_ASPECT,
						hoverStrength: 0
					}
				});
				stop();
				if (dead || id !== run) return;

				const lw = Math.round(logoBox.clientWidth);
				const lh = Math.round(lw / LOGO_ASPECT);
				let logoArt: HTMLCanvasElement | null = null;
				let padX = 0;
				let padY = 0;
				if (logoImg && lw > 0 && lh > 0) {
					try {
						const art = document.createElement('canvas');
						const stopLogo = await asciify(prepareLogo(logoImg, lw, lh, light), art, {
							fontSize: CELL,
							options: {
								colorMode: 'accent',
								accentColor: dimColor,
								invert: light,
								charset: RAMP,
								charSpacing: 1,
								charAspect: CHAR_ASPECT,
								hoverStrength: 0
							}
						});
						stopLogo();
						if (dead || id !== run) return;
						const lctx = art.getContext('2d');
						if (lctx && art.width && art.height) {
							lctx.save();
							lctx.globalCompositeOperation = 'source-atop';
							lctx.fillStyle = accentColor;
							lctx.beginPath();
							lctx.arc(
								art.width * ORB_CX,
								art.height * ORB_CY,
								art.width * ORB_R,
								0,
								Math.PI * 2
							);
							lctx.fill();
							lctx.globalCompositeOperation = 'destination-in';
							const fade = lctx.createLinearGradient(0, art.height * 0.68, 0, art.height);
							fade.addColorStop(0, 'rgba(0,0,0,1)');
							fade.addColorStop(1, 'rgba(0,0,0,0)');
							lctx.fillStyle = fade;
							lctx.fillRect(0, 0, art.width, art.height);
							lctx.restore();
						}
						padX = Math.round(art.width * LOGO_BLEED);
						padY = Math.round(art.height * LOGO_BLEED);
						logoCanvas.width = art.width + padX * 2;
						logoCanvas.height = art.height + padY * 2;
						const bctx = logoCanvas.getContext('2d');
						if (bctx) {
							bctx.clearRect(0, 0, logoCanvas.width, logoCanvas.height);
							bctx.drawImage(art, padX, padY);
						}
						logoArt = art;
					} catch {
						logoCanvas.style.display = 'none';
					}
				}

				ready = true;
				updateRects();
				if (still) {
					backdrop.style.opacity = '1';
					entered = true;
					return;
				}
				makeGlow(canvas, glow, accentColor);
				if (logoArt) makeGlow(logoArt, logoGlow, accentColor);
				window.addEventListener('pointermove', move, { passive: true });
				if (!entered && gsap) {
					backdrop.style.opacity = '0';
					const pt = assemble(
						canvas,
						glow,
						gsap,
						Math.floor(w / CELL),
						Math.floor(h / (CELL / CHAR_ASPECT)),
						MAX_PARTS,
						0,
						(p) => {
							backdrop.style.opacity = String(Math.min(1, Math.max(0, (p - 0.35) / 0.55)));
						}
					);
					if (pt) tls.push(pt);
					if (logoArt) {
						const lt = assemble(
							logoCanvas,
							logoGlow,
							gsap,
							Math.floor(lw / CELL),
							Math.floor(lh / (CELL / CHAR_ASPECT)),
							LOGO_MAX_PARTS,
							0.12,
							undefined,
							logoArt,
							padX,
							padY
						);
						if (lt) tls.push(lt);
					}
				} else {
					backdrop.style.opacity = '1';
				}
				entered = true;
			} catch {
				canvas.style.display = 'none';
			}
		};

		const later = (fn: () => void) => {
			if (typeof requestIdleCallback === 'function') idle = requestIdleCallback(fn, { timeout: 600 });
			else idle = setTimeout(fn, 150) as unknown as number;
		};

		Promise.all([import('asciify-engine'), load(SRC), load(LOGO_SRC).catch(() => null), loadGsap()])
			.then(([mod, loaded, loadedLogo, motion]) => {
				if (dead) return;
				asciify = mod.asciify;
				gsap = motion?.gsap;
				img = loaded;
				logoImg = loadedLogo;
				later(render);
				mo = new MutationObserver(render);
				mo.observe(document.documentElement, {
					attributes: true,
					attributeFilter: ['data-theme', 'data-motion']
				});
				ro = new ResizeObserver(() => {
					updateRects();
					const h = Math.round(stage.clientHeight);
					if (!h || !lastH || h === lastH) return;
					clearTimeout(resizeTimer);
					resizeTimer = setTimeout(() => {
						if (Math.round(stage.clientHeight) !== lastH) render();
					}, 180);
				});
				ro.observe(stage);
				window.addEventListener('resize', updateRects, { passive: true });
			})
			.catch(() => {
				canvas.style.display = 'none';
			});

		return () => {
			dead = true;
			tls.forEach((t) => t.kill());
			mo?.disconnect();
			ro?.disconnect();
			clearTimeout(resizeTimer);
			window.removeEventListener('resize', updateRects);
			window.removeEventListener('pointermove', move);
			cancelAnimationFrame(raf);
			if (typeof cancelIdleCallback === 'function') cancelIdleCallback(idle);
			else clearTimeout(idle);
		};
	});
</script>

<div bind:this={stage} class="stage" class:ready>
	<div bind:this={logoBox} class="logo-layer" aria-hidden="true">
		<canvas bind:this={logoCanvas}></canvas>
		<canvas bind:this={logoGlow} class="glow"></canvas>
	</div>
	<div bind:this={box} class="portrait" role="img" aria-label="Portrait of Abdul Jawad Azizi">
		<div bind:this={backdrop} class="portrait-backdrop" aria-hidden="true"></div>
		<canvas bind:this={canvas} aria-hidden="true"></canvas>
		<canvas bind:this={glow} class="glow" aria-hidden="true"></canvas>
	</div>
</div>

<style>
	.stage {
		position: fixed; top: 50%; right: 8rem; z-index: 1; transform: translateY(-50%);
		height: 78dvh; aspect-ratio: 373 / 669; pointer-events: none;
		opacity: 0;
		transition: opacity 0.45s ease;
	}
	.stage.ready { opacity: 1; }
	@media (prefers-reduced-motion: reduce) {
		.stage { transition: none; }
	}
	.logo-layer {
		position: absolute; top: 16%; left: -14%; width: 126%; aspect-ratio: 592 / 568; z-index: 0;
	}
	.portrait {
		position: relative; z-index: 1; width: 100%; height: 100%;
		-webkit-mask-image: linear-gradient(to bottom, #000 68%, transparent 100%), linear-gradient(to right, transparent 0%, #000 14%, #000 86%, transparent 100%);
		-webkit-mask-composite: source-in;
		mask-image: linear-gradient(to bottom, #000 68%, transparent 100%), linear-gradient(to right, transparent 0%, #000 14%, #000 86%, transparent 100%);
		mask-composite: intersect;
	}
	.portrait-backdrop {
		position: absolute; inset: 0; z-index: 0; background: var(--bg); opacity: 0;
		-webkit-mask-image: url('/portrait.webp');
		-webkit-mask-size: 100% 100%;
		-webkit-mask-repeat: no-repeat;
		mask-image: url('/portrait.webp');
		mask-size: 100% 100%;
		mask-repeat: no-repeat;
	}
	.portrait canvas,
	.logo-layer canvas { display: block; height: 100%; width: 100%; background: transparent; }
	.portrait > canvas:first-of-type { position: relative; z-index: 1; }
	.logo-layer > canvas:first-of-type {
		position: absolute;
		top: -85%;
		left: -85%;
		width: 270%;
		height: 270%;
		z-index: 1;
		opacity: 0.44;
	}
	:global(html[data-theme='light']) .logo-layer > canvas:first-of-type { opacity: 0.4; }
	.glow {
		position: absolute; inset: 0; z-index: 2; opacity: 0;
		-webkit-mask-image: radial-gradient(circle 110px at var(--mx, -9999px) var(--my, -9999px), #000 0%, transparent 100%);
		mask-image: radial-gradient(circle 110px at var(--mx, -9999px) var(--my, -9999px), #000 0%, transparent 100%);
	}
</style>
