/**
 * Efecto pixel art para el wallpaper propio: la imagen se reduce a bloques, aparece
 * "armándose" de bloques grandes a pequeños, y sus zonas claras titilan como luces.
 * Se pausa con la pestaña oculta y respeta "reducir movimiento".
 */
export interface PixelRunner {
  stop(): void;
  update(o: { pixel: number }): void;
}

const REVEAL_MS = 1400;
const TICK_MS = 90;
const MAX_LIGHTS = 3500;

export function runPixelImage(canvas: HTMLCanvasElement, src: string, initialPixel: number): PixelRunner {
  const ctx = canvas.getContext('2d', { alpha: false })!;
  const low = document.createElement('canvas');
  const lctx = low.getContext('2d', { willReadFrequently: true })!;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const img = new Image();
  let pixel = initialPixel;
  let base: ImageData | null = null;
  let work: ImageData | null = null;
  let lights: { i: number; speed: number; phase: number }[] = [];
  let builtFor = '';
  let start = 0;
  let raf = 0;
  let last = 0;
  let stopped = false;

  /** Reduce la imagen (recortada para cubrir) al tamaño de la rejilla de bloques. */
  const build = (size: number) => {
    const cw = canvas.clientWidth || 1;
    const ch = canvas.clientHeight || 1;
    const lw = Math.max(1, Math.ceil(cw / size));
    const lh = Math.max(1, Math.ceil(ch / size));
    const key = `${lw}x${lh}`;
    if (key === builtFor) return;
    builtFor = key;
    low.width = lw;
    low.height = lh;
    const k = Math.max(lw / img.naturalWidth, lh / img.naturalHeight);
    const dw = img.naturalWidth * k;
    const dh = img.naturalHeight * k;
    lctx.imageSmoothingEnabled = true;
    lctx.imageSmoothingQuality = 'high';
    lctx.drawImage(img, (lw - dw) / 2, (lh - dh) / 2, dw, dh);
    base = lctx.getImageData(0, 0, lw, lh);
    work = new ImageData(new Uint8ClampedArray(base.data), lw, lh);
    // Las zonas claras serán las "luces" que titilan.
    lights = [];
    const d = base.data;
    for (let i = 0; i < d.length; i += 4) {
      const luma = (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) / 255;
      if (luma > 0.62) lights.push({ i, speed: 0.0015 + ((i * 7919) % 97) / 97 / 300, phase: ((i * 104729) % 628) / 100 });
    }
    if (lights.length > MAX_LIGHTS) {
      const step = lights.length / MAX_LIGHTS;
      lights = Array.from({ length: MAX_LIGHTS }, (_, j) => lights[Math.floor(j * step)]);
    }
  };

  const draw = (t: number) => {
    if (!img.naturalWidth) return;
    const cw = canvas.clientWidth || 1;
    const ch = canvas.clientHeight || 1;
    if (canvas.width !== cw || canvas.height !== ch) {
      canvas.width = cw;
      canvas.height = ch;
    }
    const still = reduce.matches;
    const k = still ? 1 : Math.min(1, (t - start) / REVEAL_MS);
    // Aparece de bloques grandes a su tamaño final.
    const size = Math.max(pixel, Math.round(pixel + (48 - pixel) * (1 - k) ** 2));
    build(size);
    if (!base || !work) return;
    const b = base.data;
    const w = work.data;
    w.set(b);
    if (!still)
      for (const l of lights) {
        const f = 1 + 0.32 * Math.sin(t * l.speed + l.phase);
        w[l.i] = b[l.i] * f;
        w[l.i + 1] = b[l.i + 1] * f;
        w[l.i + 2] = b[l.i + 2] * f;
      }
    lctx.putImageData(work, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(low, 0, 0, cw, ch);
  };

  const loop = (t: number) => {
    if (stopped) return;
    raf = requestAnimationFrame(loop);
    if (document.hidden || t - last < TICK_MS) return;
    last = t;
    draw(t);
    if (reduce.matches) cancelAnimationFrame(raf);
  };

  const ro = new ResizeObserver(() => {
    builtFor = '';
    draw(performance.now());
  });
  img.onload = () => {
    start = performance.now();
    ro.observe(canvas);
    raf = requestAnimationFrame(loop);
  };
  img.src = src;

  const onVisible = () => {
    if (!document.hidden && !stopped && !reduce.matches) {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(loop);
    }
  };
  document.addEventListener('visibilitychange', onVisible);

  return {
    stop() {
      stopped = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVisible);
    },
    update(o) {
      pixel = o.pixel;
      builtFor = '';
      draw(performance.now());
    },
  };
}
