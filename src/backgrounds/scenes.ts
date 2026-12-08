/**
 * Fondos animados en 3D con canvas 2D y proyección en perspectiva propia.
 * Sin librerías: cada escena es una función que dibuja un cuadro en el tiempo t.
 */
import type { BgPalette, SceneName } from '../types';
import { PALETTES, type Palette } from './palettes';

export interface Scene {
  frame(t: number): void;
  resize(w: number, h: number): void;
}

type Ctx = CanvasRenderingContext2D;
type SceneFactory = (ctx: Ctx, w: number, h: number, p: Palette) => Scene;

/** Generador pseudoaleatorio con semilla: cada escena se ve igual al abrir. */
function rng(seed = 7) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

function alpha(hex: string, a: number) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${Math.max(0, Math.min(1, a)).toFixed(3)})`;
}

function clear(ctx: Ctx, w: number, h: number, p: Palette) {
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = p.ground;
  ctx.fillRect(0, 0, w, h);
}

/** Rejilla infinita hacia el horizonte con un sol a rayas. */
const synthwave: SceneFactory = (ctx, w, h, p) => {
  let W = w;
  let H = h;
  return {
    resize(nw, nh) {
      W = nw;
      H = nh;
    },
    frame(t) {
      clear(ctx, W, H, p);
      const hy = H * 0.56;
      const sky = ctx.createLinearGradient(0, 0, 0, hy);
      sky.addColorStop(0, p.ground);
      sky.addColorStop(1, alpha(p.colors[0], 0.22));
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, hy);
      ctx.fillStyle = p.ground;
      ctx.fillRect(0, hy, W, H - hy);

      // Sol con franjas que bajan.
      const r = Math.min(W, H) * 0.2;
      const cx = W / 2;
      const cy = hy - r * 0.35;
      const sun = ctx.createLinearGradient(0, cy - r, 0, cy + r);
      sun.addColorStop(0, p.colors[2] ?? p.colors[0]);
      sun.addColorStop(1, p.colors[1] ?? p.colors[0]);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, W, hy);
      ctx.clip();
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fillStyle = sun;
      ctx.shadowColor = p.colors[0];
      ctx.shadowBlur = 60;
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = sky;
      for (let i = 0; i < 7; i++) {
        const y = cy + r * 0.05 + i * r * 0.14 + ((t * 0.02) % (r * 0.14));
        ctx.fillStyle = p.ground;
        ctx.fillRect(cx - r, y, r * 2, 2 + i * 1.6);
      }
      ctx.restore();

      // Suelo en perspectiva.
      const fov = H * 0.9;
      const camH = 1;
      ctx.lineWidth = 1.4;
      ctx.globalCompositeOperation = 'lighter';
      const offset = (t * 0.0012) % 1;
      for (let i = 0; i < 40; i++) {
        const z = i + 1 - offset;
        const y = hy + (camH * fov) / (z * 2.2);
        if (y > H) continue;
        ctx.strokeStyle = alpha(p.colors[0], Math.min(1, 1.4 / Math.sqrt(z)));
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
        ctx.stroke();
      }
      for (let x = -24; x <= 24; x++) {
        const nearZ = 0.35;
        const farZ = 60;
        const x1 = W / 2 + (x * fov) / (nearZ * 6);
        const y1 = hy + (camH * fov) / (nearZ * 2.2);
        const x2 = W / 2 + (x * fov) / (farZ * 6);
        const g = ctx.createLinearGradient(0, hy, 0, H);
        g.addColorStop(0, alpha(p.colors[0], 0.05));
        g.addColorStop(1, alpha(p.colors[0], 0.9));
        ctx.strokeStyle = g;
        ctx.beginPath();
        ctx.moveTo(x2, hy);
        ctx.lineTo(x1, y1);
        ctx.stroke();
      }
      ctx.globalCompositeOperation = 'source-over';
    },
  };
};

/** Viaje entre estrellas: puntos que vienen hacia la cámara dejando estela. */
const warp: SceneFactory = (ctx, w, h, p) => {
  const rand = rng(11);
  const N = 700;
  const stars = Array.from({ length: N }, () => ({
    x: rand() * 2 - 1,
    y: rand() * 2 - 1,
    z: rand(),
    c: p.colors[Math.floor(rand() * p.colors.length)],
  }));
  let W = w;
  let H = h;
  let last = 0;
  return {
    resize(nw, nh) {
      W = nw;
      H = nh;
    },
    frame(t) {
      const dt = last ? Math.min(64, t - last) : 16;
      last = t;
      ctx.fillStyle = alpha(p.ground, 0.35);
      ctx.fillRect(0, 0, W, H);
      const fov = Math.max(W, H) * 0.5;
      const cx = W / 2;
      const cy = H / 2;
      ctx.globalCompositeOperation = 'lighter';
      for (const s of stars) {
        const prevZ = s.z;
        s.z -= dt * 0.00018;
        if (s.z <= 0.02) {
          s.z = 1;
          continue;
        }
        const sx = cx + (s.x / s.z) * fov * 0.6;
        const sy = cy + (s.y / s.z) * fov * 0.6;
        const px = cx + (s.x / prevZ) * fov * 0.6;
        const py = cy + (s.y / prevZ) * fov * 0.6;
        if (sx < -50 || sx > W + 50 || sy < -50 || sy > H + 50) {
          s.z = 1;
          continue;
        }
        const a = Math.min(1, 0.2 + (1 - s.z) * 1.2);
        ctx.strokeStyle = alpha(s.c, a);
        ctx.lineWidth = 0.6 + (1 - s.z) * 2.4;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(sx, sy);
        ctx.stroke();
        ctx.fillStyle = alpha(s.c, a);
        ctx.fillRect(sx - 0.8, sy - 0.8, 1.6, 1.6);
      }
      ctx.globalCompositeOperation = 'source-over';
    },
  };
};

/** Globo de puntos que gira, con anillos en órbita. */
const globe: SceneFactory = (ctx, w, h, p) => {
  const N = 900;
  const pts = Array.from({ length: N }, (_, i) => {
    const y = 1 - (i / (N - 1)) * 2;
    const r = Math.sqrt(1 - y * y);
    const th = i * Math.PI * (3 - Math.sqrt(5));
    return [Math.cos(th) * r, y, Math.sin(th) * r] as const;
  });
  let W = w;
  let H = h;
  return {
    resize(nw, nh) {
      W = nw;
      H = nh;
    },
    frame(t) {
      clear(ctx, W, H, p);
      const R = Math.min(W, H) * 0.32;
      const cx = W * 0.62;
      const cy = H * 0.52;
      const halo = ctx.createRadialGradient(cx, cy, R * 0.2, cx, cy, R * 1.8);
      halo.addColorStop(0, alpha(p.colors[0], 0.18));
      halo.addColorStop(1, alpha(p.colors[0], 0));
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, W, H);
      const a = t * 0.00018;
      const tilt = 0.42;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const ct = Math.cos(tilt);
      const st = Math.sin(tilt);
      const cam = 3.2;
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < N; i++) {
        const [x0, y0, z0] = pts[i];
        const x1 = x0 * ca + z0 * sa;
        const z1 = -x0 * sa + z0 * ca;
        const y2 = y0 * ct - z1 * st;
        const z2 = y0 * st + z1 * ct;
        const k = cam / (cam + z2);
        const front = z2 < 0;
        ctx.fillStyle = alpha(p.colors[i % 9 === 0 ? 1 : 0], front ? 0.95 : 0.22);
        const size = (front ? 2.1 : 1.2) * k;
        ctx.fillRect(cx + x1 * R * k - size / 2, cy + y2 * R * k - size / 2, size, size);
      }
      // Anillos.
      for (let ring = 0; ring < 2; ring++) {
        const rr = R * (1.35 + ring * 0.28);
        ctx.strokeStyle = alpha(p.colors[ring + 1] ?? p.colors[0], 0.5);
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(cx, cy, rr, rr * 0.22, -0.35 + ring * 0.5 + Math.sin(t * 0.0002) * 0.05, 0, Math.PI * 2);
        ctx.stroke();
        const m = t * 0.0006 * (ring ? -1 : 1);
        ctx.fillStyle = p.colors[ring + 1] ?? p.colors[0];
        const ang = -0.35 + ring * 0.5;
        const ex = Math.cos(m) * rr;
        const ey = Math.sin(m) * rr * 0.22;
        ctx.beginPath();
        ctx.arc(cx + ex * Math.cos(ang) - ey * Math.sin(ang), cy + ex * Math.sin(ang) + ey * Math.cos(ang), 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';
    },
  };
};

/** Terreno de ondas en malla visto desde arriba, que se mueve hacia el horizonte. */
const waves: SceneFactory = (ctx, w, h, p) => {
  let W = w;
  let H = h;
  return {
    resize(nw, nh) {
      W = nw;
      H = nh;
    },
    frame(t) {
      clear(ctx, W, H, p);
      const hy = H * 0.4;
      const fov = H * 0.42;
      const camH = 1.7;
      const rows = 46;
      const cols = 70;
      const s = t * 0.0008;
      const glow = ctx.createLinearGradient(0, hy - H * 0.2, 0, hy + H * 0.1);
      glow.addColorStop(0, alpha(p.colors[0], 0));
      glow.addColorStop(1, alpha(p.colors[0], 0.16));
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, W, hy + H * 0.1);
      ctx.lineWidth = 1.3;
      ctx.globalCompositeOperation = 'lighter';
      const drift = (s * 1.6) % 0.5;
      for (let r = rows; r >= 0; r--) {
        const z = 0.9 + r * 0.42 - drift;
        const wz = z + s * 1.6; // coordenada del mundo: la malla avanza
        const near = 1 - r / rows;
        const ci = Math.min(p.colors.length - 1, Math.floor((1 - near) * p.colors.length));
        ctx.strokeStyle = alpha(p.colors[ci], 0.1 + 0.85 * near);
        ctx.beginPath();
        for (let c = 0; c <= cols; c++) {
          const u = c / cols - 0.5;
          const x = u * z * 2.6 * (W / H); // cada fila cubre todo el ancho visible
          const y = Math.sin(x * 0.9 + s * 2) * Math.cos(wz * 0.8) * 0.45 + Math.sin(x * 0.35 - wz * 0.5 + s) * 0.35;
          const sx = W / 2 + (x * fov) / z;
          const sy = hy + ((camH - y) * fov) / z;
          if (c === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.stroke();
      }
      ctx.globalCompositeOperation = 'source-over';
    },
  };
};

/** Cubos de alambre que flotan y giran acercándose. */
const cubes: SceneFactory = (ctx, w, h, p) => {
  const rand = rng(23);
  const V = [-1, 1].flatMap((x) => [-1, 1].flatMap((y) => [-1, 1].map((z) => [x, y, z])));
  const E = [
    [0, 1],
    [0, 2],
    [0, 4],
    [1, 3],
    [1, 5],
    [2, 3],
    [2, 6],
    [3, 7],
    [4, 5],
    [4, 6],
    [5, 7],
    [6, 7],
  ];
  const items = Array.from({ length: 18 }, (_, i) => ({
    x: (rand() - 0.5) * 14,
    y: (rand() - 0.5) * 8,
    z: 3 + rand() * 18,
    s: 0.4 + rand() * 0.8,
    rx: rand() * 6,
    ry: rand() * 6,
    vx: (rand() - 0.5) * 0.0016,
    vy: (rand() - 0.5) * 0.0016,
    c: p.colors[i % p.colors.length],
  }));
  let W = w;
  let H = h;
  let last = 0;
  return {
    resize(nw, nh) {
      W = nw;
      H = nh;
    },
    frame(t) {
      const dt = last ? Math.min(64, t - last) : 16;
      last = t;
      clear(ctx, W, H, p);
      const fov = Math.min(W, H) * 0.9;
      items.sort((a, b) => b.z - a.z);
      ctx.globalCompositeOperation = 'lighter';
      for (const it of items) {
        it.z -= dt * 0.0012;
        it.rx += it.vx * dt;
        it.ry += it.vy * dt;
        if (it.z < 1) it.z = 21;
        const cxr = Math.cos(it.rx);
        const sxr = Math.sin(it.rx);
        const cyr = Math.cos(it.ry);
        const syr = Math.sin(it.ry);
        const pr = V.map(([x, y, z]) => {
          const y1 = y * cxr - z * sxr;
          const z1 = y * sxr + z * cxr;
          const x2 = x * cyr + z1 * syr;
          const z2 = -x * syr + z1 * cyr;
          const Z = it.z + z2 * it.s;
          return [W / 2 + ((it.x + x2 * it.s) * fov) / Z, H / 2 + ((it.y + y1 * it.s) * fov) / Z];
        });
        const fade = Math.min(1, (21 - it.z) / 4) * Math.min(1, (it.z - 1) / 2);
        ctx.strokeStyle = alpha(it.c, 0.85 * fade);
        ctx.lineWidth = Math.max(0.6, (3.2 / it.z) * 3);
        ctx.beginPath();
        for (const [a, b] of E) {
          ctx.moveTo(pr[a][0], pr[a][1]);
          ctx.lineTo(pr[b][0], pr[b][1]);
        }
        ctx.stroke();
      }
      ctx.globalCompositeOperation = 'source-over';
    },
  };
};

/** Red de partículas en 3D: nodos que se mueven y se unen cuando están cerca. */
const plexus: SceneFactory = (ctx, w, h, p) => {
  const rand = rng(5);
  const pts = Array.from({ length: 110 }, () => ({
    x: rand() * 2 - 1,
    y: rand() * 2 - 1,
    z: rand() * 2 - 1,
    vx: (rand() - 0.5) * 0.0003,
    vy: (rand() - 0.5) * 0.0003,
    vz: (rand() - 0.5) * 0.0003,
  }));
  let W = w;
  let H = h;
  let last = 0;
  return {
    resize(nw, nh) {
      W = nw;
      H = nh;
    },
    frame(t) {
      const dt = last ? Math.min(64, t - last) : 16;
      last = t;
      clear(ctx, W, H, p);
      const a = t * 0.00008;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const R = Math.max(W, H) * 0.55;
      const proj = pts.map((q) => {
        for (const k of ['x', 'y', 'z'] as const) {
          const vk = ('v' + k) as 'vx' | 'vy' | 'vz';
          q[k] += q[vk] * dt;
          if (q[k] > 1 || q[k] < -1) q[vk] *= -1;
        }
        const x = q.x * ca + q.z * sa;
        const z = -q.x * sa + q.z * ca;
        const k = 2.4 / (2.4 + z);
        return [W / 2 + x * R * k, H / 2 + q.y * R * 0.62 * k, z, q] as const;
      });
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineWidth = 1;
      for (let i = 0; i < pts.length; i++) {
        for (let j = i + 1; j < pts.length; j++) {
          const A = pts[i];
          const B = pts[j];
          const d = Math.hypot(A.x - B.x, A.y - B.y, A.z - B.z);
          if (d > 0.42) continue;
          ctx.strokeStyle = alpha(p.colors[(i + j) % p.colors.length], (1 - d / 0.42) * 0.6);
          ctx.beginPath();
          ctx.moveTo(proj[i][0], proj[i][1]);
          ctx.lineTo(proj[j][0], proj[j][1]);
          ctx.stroke();
        }
      }
      for (let i = 0; i < proj.length; i++) {
        const [x, y, z] = proj[i];
        const s = 2.6 - z;
        ctx.fillStyle = p.colors[i % p.colors.length];
        ctx.beginPath();
        ctx.arc(x, y, s, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';
    },
  };
};

/** Aurora: grandes manchas de luz que se mezclan y cambian de lugar. */
const aurora: SceneFactory = (ctx, w, h, p) => {
  let W = w;
  let H = h;
  const blobs = p.colors.slice(0, 4).map((c, i) => ({ c, ph: i * 1.7, sp: 0.6 + i * 0.17 }));
  return {
    resize(nw, nh) {
      W = nw;
      H = nh;
    },
    frame(t) {
      clear(ctx, W, H, p);
      const s = t * 0.00018;
      ctx.globalCompositeOperation = 'lighter';
      for (const b of blobs) {
        const x = W * (0.5 + 0.38 * Math.sin(s * b.sp + b.ph));
        const y = H * (0.45 + 0.3 * Math.cos(s * b.sp * 1.3 + b.ph * 2));
        const r = Math.max(W, H) * (0.38 + 0.08 * Math.sin(s * 2 + b.ph));
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, alpha(b.c, 0.42));
        g.addColorStop(1, alpha(b.c, 0));
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
      }
      // Cortinas finas que ondulan.
      ctx.lineWidth = 1;
      for (let i = 0; i < 26; i++) {
        ctx.strokeStyle = alpha(p.colors[i % p.colors.length], 0.12);
        ctx.beginPath();
        for (let x = 0; x <= W; x += 24) {
          const y = H * 0.3 + Math.sin(x * 0.004 + s * 3 + i * 0.25) * H * 0.12 + i * 6;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      ctx.globalCompositeOperation = 'source-over';
    },
  };
};

const FACTORIES: Record<SceneName, SceneFactory> = { synthwave, warp, globe, waves, cubes, plexus, aurora };

export interface Runner {
  stop(): void;
  update(opts: Partial<RunnerOpts>): void;
}

export interface RunnerOpts {
  scene: SceneName;
  palette: BgPalette;
  speed: number;
  animate: boolean;
  /** Tope de resolución, para cuidar la batería. */
  maxDpr?: number;
}

/** Corre una escena en un canvas: se pausa con la pestaña oculta y respeta "reducir movimiento". */
export function runScene(canvas: HTMLCanvasElement, initial: RunnerOpts): Runner {
  const ctx = canvas.getContext('2d', { alpha: false })!;
  let opts = { ...initial };
  let scene: Scene;
  let raf = 0;
  let clock = 12_000; // empezar con la escena ya en marcha
  let lastReal = 0;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');

  const size = () => {
    const dpr = Math.min(devicePixelRatio || 1, opts.maxDpr ?? 1.5);
    const w = canvas.clientWidth || 1;
    const h = canvas.clientHeight || 1;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return [w, h] as const;
  };
  const build = () => {
    const [w, h] = size();
    scene = FACTORIES[opts.scene](ctx, w, h, PALETTES[opts.palette]);
    // Varios cuadros de arranque para que las escenas con estela no empiecen vacías.
    for (let i = 0; i < 30; i++) scene.frame((clock += 16));
  };
  const moving = () => opts.animate && !reduce.matches && document.visibilityState === 'visible';
  const loop = (now: number) => {
    const dt = lastReal ? Math.min(64, now - lastReal) : 16;
    lastReal = now;
    clock += dt * opts.speed;
    scene.frame(clock);
    raf = moving() ? requestAnimationFrame(loop) : 0;
  };
  const kick = () => {
    if (raf) return;
    lastReal = 0;
    if (moving()) raf = requestAnimationFrame(loop);
    else scene.frame(clock);
  };
  const ro = new ResizeObserver(() => {
    const [w, h] = size();
    scene.resize(w, h);
    scene.frame(clock);
  });
  const onVis = () => kick();

  build();
  kick();
  ro.observe(canvas);
  document.addEventListener('visibilitychange', onVis);
  reduce.addEventListener('change', onVis);

  return {
    stop() {
      cancelAnimationFrame(raf);
      raf = 0;
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      reduce.removeEventListener('change', onVis);
    },
    update(next) {
      const rebuild = (next.scene && next.scene !== opts.scene) || (next.palette && next.palette !== opts.palette);
      opts = { ...opts, ...next };
      if (rebuild) build();
      cancelAnimationFrame(raf);
      raf = 0;
      kick();
    },
  };
}
