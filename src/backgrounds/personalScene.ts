/**
 * Anima un fondo personal: la imagen en pixel art (con luces que titilan), profundidad 3D
 * por paralaje con el puntero (imagen y efecto se mueven a distinta velocidad) y una capa
 * de efecto encima: lluvia, luces de sirena o motas de luz.
 */
import type { PersonalBg } from '../personal';

export interface PersonalRunner {
  stop(): void;
  update(o: { animate: boolean; speed: number }): void;
}

const TICK_MS = 33;
const MARGIN = 28; // margen extra para que el paralaje no deje bordes
const RED = '255,31,61';
const BLUE = '42,99,255';

export function runPersonal(canvas: HTMLCanvasElement, bg: PersonalBg, init: { animate: boolean; speed: number }): PersonalRunner {
  const ctx = canvas.getContext('2d', { alpha: false })!;
  const low = document.createElement('canvas');
  const lctx = low.getContext('2d', { willReadFrequently: true })!;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const img = new Image();
  let opts = { ...init };
  let W = 1;
  let H = 1;
  let fill = '#000';
  let bright = false; // fondo claro: las luces se pintan normales, no sumadas
  let base: ImageData | null = null;
  let work: ImageData | null = null;
  let lights: { i: number; speed: number; phase: number }[] = [];
  let drops: { x: number; y: number; len: number; v: number }[] = [];
  let motes: { x: number; y: number; r: number; v: number; ph: number }[] = [];
  let raf = 0;
  let last = 0;
  let clock = 5000;
  let stopped = false;
  // Paralaje: posición del puntero (-0.5…0.5), suavizada.
  const ptr = { x: 0, y: 0, tx: 0, ty: 0 };
  let flash = 0;
  let nextBolt = 9000;

  const moving = () => opts.animate && !reduce.matches && !document.hidden;

  /** Coloca la imagen (recortada) sobre un área de w×h y la devuelve escalada al canvas dado. */
  const paint = (c: CanvasRenderingContext2D, w: number, h: number) => {
    const sx = bg.crop.x * img.naturalWidth;
    const sy = bg.crop.y * img.naturalHeight;
    const sw = bg.crop.w * img.naturalWidth;
    const sh = bg.crop.h * img.naturalHeight;
    const k = bg.fit === 'cover' ? Math.max(w / sw, h / sh) : Math.min(w / sw, (h * 0.84) / sh);
    const dw = sw * k;
    const dh = sh * k;
    c.fillStyle = fill;
    c.fillRect(0, 0, w, h);
    c.imageSmoothingEnabled = true;
    c.imageSmoothingQuality = 'high';
    c.drawImage(img, sx, sy, sw, sh, (w - dw) * bg.align, bg.fit === 'cover' ? (h - dh) / 2 : h - dh - h * 0.04, dw, dh);
  };

  const layout = () => {
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    W = canvas.clientWidth || 1;
    H = canvas.clientHeight || 1;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const aw = W + MARGIN * 2;
    const ah = H + MARGIN * 2;
    const px = bg.pixel || 1;
    low.width = Math.ceil(aw / px);
    low.height = Math.ceil(ah / px);
    if (bg.pixel) {
      lctx.save();
      lctx.scale(1 / px, 1 / px);
      paint(lctx, aw, ah);
      lctx.restore();
    } else {
      low.width = Math.round(aw * dpr);
      low.height = Math.round(ah * dpr);
      lctx.save();
      lctx.scale(dpr, dpr);
      paint(lctx, aw, ah);
      lctx.restore();
    }
    base = lctx.getImageData(0, 0, low.width, low.height);
    work = new ImageData(new Uint8ClampedArray(base.data), low.width, low.height);
    lights = [];
    if (bg.twinkle && bg.pixel) {
      const d = base.data;
      for (let i = 0; i < d.length; i += 4) {
        const luma = (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) / 255;
        if (luma > 0.6) lights.push({ i, speed: 0.002 + ((i * 7919) % 97) / 97 / 250, phase: ((i * 104729) % 628) / 100 });
      }
      if (lights.length > 4000) lights = lights.filter((_, j) => j % Math.ceil(lights.length / 4000) === 0);
    }
    const n = Math.round((W * H) / 2600);
    drops = Array.from({ length: Math.min(600, n) }, () => ({
      x: Math.random() * (W + 200) - 100,
      y: Math.random() * H,
      len: 10 + Math.random() * 22,
      v: 0.7 + Math.random() * 0.8,
    }));
    motes = Array.from({ length: 40 }, () => ({
      x: Math.random() * W,
      y: Math.random() * H,
      r: 1 + Math.random() * 3,
      v: 0.2 + Math.random() * 0.6,
      ph: Math.random() * 7,
    }));
  };

  const sampleFill = () => {
    if (bg.background !== 'auto') return (fill = bg.background);
    const c = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
    c.drawImage(img, 0, 0, 1, 1, 0, 0, 1, 1);
    const [r, g, b] = c.getImageData(0, 0, 1, 1).data;
    fill = `rgb(${r},${g},${b})`;
    bright = (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.6;
  };

  const strobe = (t: number, off: number) => {
    const ph = ((t + off) % 900) / 900;
    return ph < 0.12 || (ph > 0.2 && ph < 0.32) ? 1 : 0.08;
  };

  const drawFx = (t: number, dt: number) => {
    const fx = ptr.x * 46;
    const fy = ptr.y * 30;
    if (bg.fx === 'rain') {
      ctx.strokeStyle = 'rgba(200,215,255,0.32)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (const d of drops) {
        d.y += d.v * dt * 1.1;
        d.x += d.v * dt * 0.18;
        if (d.y > H) {
          d.y = -d.len;
          d.x = Math.random() * (W + 200) - 100;
        }
        ctx.moveTo(d.x + fx, d.y + fy);
        ctx.lineTo(d.x + fx + d.len * 0.16, d.y + fy + d.len);
      }
      ctx.stroke();
      // Neblina abajo y algún relámpago lejano.
      const mist = ctx.createLinearGradient(0, H * 0.7, 0, H);
      mist.addColorStop(0, 'rgba(120,130,160,0)');
      mist.addColorStop(1, 'rgba(120,130,160,0.18)');
      ctx.fillStyle = mist;
      ctx.fillRect(0, H * 0.7, W, H * 0.3);
      if (t > nextBolt) {
        flash = 1;
        nextBolt = t + 14000 + Math.random() * 18000;
      }
      if (flash > 0.01) {
        ctx.fillStyle = `rgba(220,230,255,${(flash * 0.28).toFixed(3)})`;
        ctx.fillRect(0, 0, W, H);
        flash *= 0.86;
      }
    } else if (bg.fx === 'sirens') {
      ctx.globalCompositeOperation = bright ? 'source-over' : 'lighter';
      const k = bright ? 1.15 : 1;
      for (const [col, side, off] of [
        [RED, 0, 0],
        [BLUE, 1, 450],
      ] as const) {
        const a = strobe(t, off);
        const x = side ? W + fx : fx;
        const g = ctx.createRadialGradient(x, H * 0.55 + fy, 0, x, H * 0.55 + fy, Math.max(W, H) * 0.75);
        g.addColorStop(0, `rgba(${col},${(0.55 * a * k).toFixed(3)})`);
        g.addColorStop(1, `rgba(${col},0)`);
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
        // Haz giratorio desde la parte de abajo.
        const ang = t * 0.0022 + side * Math.PI;
        const ox = W * (side ? 0.78 : 0.22) + fx;
        const oy = H + 20;
        ctx.fillStyle = `rgba(${col},${((0.1 + 0.12 * a) * k).toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(ox, oy);
        ctx.lineTo(ox + Math.cos(ang - 0.08) * W * 1.4, oy - Math.abs(Math.sin(ang - 0.08)) * H * 1.6);
        ctx.lineTo(ox + Math.cos(ang + 0.08) * W * 1.4, oy - Math.abs(Math.sin(ang + 0.08)) * H * 1.6);
        ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';
    } else if (bg.fx === 'lights') {
      ctx.globalCompositeOperation = 'lighter';
      for (const m of motes) {
        m.y -= m.v * dt * 0.03;
        if (m.y < -10) m.y = H + 10;
        const a = 0.25 + 0.25 * Math.sin(t * 0.002 + m.ph);
        ctx.fillStyle = `rgba(255,214,150,${a.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(m.x + fx * 0.6, m.y + fy * 0.6, m.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';
    }
  };

  const frame = (t: number, dt: number) => {
    if (!base || !work) return;
    ptr.x += (ptr.tx - ptr.x) * 0.08;
    ptr.y += (ptr.ty - ptr.y) * 0.08;
    if (lights.length) {
      const b = base.data;
      const w = work.data;
      for (const l of lights) {
        const f = 1 + 0.35 * Math.sin(t * l.speed + l.phase);
        w[l.i] = b[l.i] * f;
        w[l.i + 1] = b[l.i + 1] * f;
        w[l.i + 2] = b[l.i + 2] * f;
      }
      lctx.putImageData(work, 0, 0);
    }
    // La imagen se mueve poco (lejos); el efecto, más (cerca): eso da la profundidad.
    ctx.imageSmoothingEnabled = !bg.pixel;
    ctx.drawImage(low, -MARGIN - ptr.x * 2 * MARGIN * 0.8, -MARGIN - ptr.y * 2 * MARGIN * 0.8, W + MARGIN * 2, H + MARGIN * 2);
    drawFx(t, dt);
  };

  const loop = (now: number) => {
    if (stopped) return;
    raf = moving() ? requestAnimationFrame(loop) : 0;
    const dt = last ? Math.min(64, now - last) : 16;
    if (raf && last && dt < TICK_MS) return;
    last = now;
    clock += dt * opts.speed;
    frame(clock, dt * opts.speed);
  };
  const kick = () => {
    if (stopped || !base) return;
    cancelAnimationFrame(raf);
    last = 0;
    raf = requestAnimationFrame(loop);
  };

  const onMove = (e: PointerEvent) => {
    ptr.tx = e.clientX / innerWidth - 0.5;
    ptr.ty = e.clientY / innerHeight - 0.5;
    if (!raf && !reduce.matches && opts.animate) kick();
  };
  const ro = new ResizeObserver(() => {
    if (!img.naturalWidth) return;
    layout();
    kick();
  });
  const onVis = () => kick();

  img.onload = () => {
    if (stopped) return;
    sampleFill();
    layout();
    ro.observe(canvas);
    kick();
  };
  img.src = bg.url;
  addEventListener('pointermove', onMove, { passive: true });
  document.addEventListener('visibilitychange', onVis);
  reduce.addEventListener('change', onVis);

  return {
    stop() {
      stopped = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      removeEventListener('pointermove', onMove);
      document.removeEventListener('visibilitychange', onVis);
      reduce.removeEventListener('change', onVis);
    },
    update(o) {
      opts = { ...opts, ...o };
      kick();
    },
  };
}
