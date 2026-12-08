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
type SceneFactory = (ctx: Ctx, w: number, h: number, p: Palette, o: { sign: string }) => Scene;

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

/** Silueta de ciudad con ventanas: edificios en fracciones del ancho/alto para sobrevivir al resize. */
interface Building {
  x: number;
  w: number;
  h: number;
  seed: number;
}
function skyline(seed: number, count: number, minH: number, maxH: number): Building[] {
  const r = rng(seed);
  const out: Building[] = [];
  let x = -0.02;
  while (x < 1.02 && out.length < count) {
    const w = 0.035 + r() * 0.07;
    out.push({ x, w, h: minH + r() * (maxH - minH), seed: Math.floor(r() * 1e6) });
    x += w + r() * 0.006;
  }
  return out;
}
/** Hash estable 0..1 para decidir qué ventanas están encendidas. */
function hash(a: number, b: number, c: number) {
  const n = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453;
  return n - Math.floor(n);
}
function drawSkyline(
  ctx: Ctx,
  W: number,
  base: number,
  H: number,
  list: Building[],
  body: string,
  win: (lit: number) => string | null,
  t: number,
  win2 = 1,
) {
  for (const b of list) {
    const bx = b.x * W;
    const bw = b.w * W;
    const bh = b.h * H;
    ctx.fillStyle = body;
    ctx.fillRect(bx, base - bh, bw, bh);
    const cw = Math.max(5, 7 * win2);
    const cols = Math.floor((bw - 6) / (cw + 4));
    const rows = Math.floor((bh - 10) / (cw + 6));
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++) {
        const hv = hash(b.seed, r, c);
        // Algunas ventanas se encienden y apagan muy despacio.
        const lit = hv < 0.32 ? 1 : hv < 0.36 ? (Math.sin(t * 0.0004 + hv * 50) > 0.2 ? 1 : 0) : 0;
        const color = lit ? win(hv) : null;
        if (!color) continue;
        ctx.fillStyle = color;
        ctx.fillRect(bx + 4 + c * (cw + 4), base - bh + 8 + r * (cw + 6), cw, cw * 1.2);
      }
  }
}

/** Calle de Nueva York de noche, con lluvia y alguien que cruza con paraguas del color de la paleta. */
const rain: SceneFactory = (ctx, w, h, p, o) => {
  let W = w;
  let H = h;
  const far = skyline(11, 40, 0.22, 0.46);
  const near = skyline(29, 30, 0.12, 0.36);
  const r = rng(5);
  const drops = Array.from({ length: 420 }, () => ({ x: r() * 1.3 - 0.15, y: r(), v: 0.55 + r() * 0.6, l: 10 + r() * 18, z: r() }));
  const splashes = Array.from({ length: 40 }, () => ({ x: r(), y: r(), ph: r() }));
  const lamps = [0.12, 0.5, 0.86];
  const warm = ['#ffd27a', '#ffb85c', '#ffe9b0'];
  return {
    resize(nw, nh) {
      W = nw;
      H = nh;
    },
    frame(t) {
      const street = H * 0.74;
      const sky = ctx.createLinearGradient(0, 0, 0, street);
      sky.addColorStop(0, '#05060c');
      sky.addColorStop(1, '#141a2b');
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, street);
      // Bruma de la ciudad.
      const haze = ctx.createRadialGradient(W * 0.5, street, 0, W * 0.5, street, W * 0.7);
      haze.addColorStop(0, alpha(p.colors[0], 0.12));
      haze.addColorStop(1, alpha(p.colors[0], 0));
      ctx.fillStyle = haze;
      ctx.fillRect(0, 0, W, street);
      drawSkyline(ctx, W, street, H, far, '#0b0f1c', (hv) => (hv < 0.2 ? 'rgba(255,214,140,0.28)' : null), t, 0.7);
      drawSkyline(ctx, W, street, H, near, '#070910', (hv) => (hv < 0.22 ? alpha(warm[Math.floor(hv * 30) % 3], 0.45 + hv * 2) : null), t);

      // El bar: fachada baja con ventanales cálidos y letrero de neón sobre la puerta.
      const bx = W * 0.58;
      const bw = Math.min(W * 0.3, 520);
      const bh = H * 0.2;
      const btop = street - bh;
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#1a0f0c';
      ctx.fillRect(bx, btop, bw, bh);
      ctx.fillStyle = '#2a1712';
      ctx.fillRect(bx - 6, btop - 10, bw + 12, 12);
      const door = { x: bx + bw * 0.42, w: bw * 0.16 };
      const glow = 0.85 + 0.15 * Math.sin(t * 0.003) * Math.sin(t * 0.0071);
      for (const [x0, x1] of [
        [bx + bw * 0.06, door.x - bw * 0.04],
        [door.x + door.w + bw * 0.04, bx + bw * 0.94],
      ]) {
        const wy = btop + bh * 0.3;
        const wh = bh * 0.55;
        const g = ctx.createLinearGradient(0, wy, 0, wy + wh);
        g.addColorStop(0, `rgba(255,176,84,${(0.85 * glow).toFixed(3)})`);
        g.addColorStop(1, `rgba(196,98,40,${(0.75 * glow).toFixed(3)})`);
        ctx.fillStyle = g;
        ctx.fillRect(x0, wy, x1 - x0, wh);
        // Marcos de la ventana y siluetas dentro.
        ctx.fillStyle = '#1a0f0c';
        for (let k = 1; k < 3; k++) ctx.fillRect(x0 + ((x1 - x0) * k) / 3 - 1.5, wy, 3, wh);
        ctx.fillRect(x0, wy + wh * 0.45, x1 - x0, 3);
        ctx.fillStyle = 'rgba(40,18,10,0.75)';
        for (let k = 0; k < 2; k++) {
          const sx = x0 + (x1 - x0) * (0.25 + k * 0.45) + Math.sin(t * 0.0006 + k * 2) * 3;
          ctx.beginPath();
          ctx.arc(sx, wy + wh * 0.55, wh * 0.11, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillRect(sx - wh * 0.13, wy + wh * 0.66, wh * 0.26, wh * 0.34);
        }
      }
      ctx.fillStyle = '#0d0706';
      ctx.fillRect(door.x, btop + bh * 0.22, door.w, bh * 0.78);
      ctx.fillStyle = `rgba(255,170,80,${(0.5 * glow).toFixed(3)})`;
      ctx.fillRect(door.x + door.w * 0.18, btop + bh * 0.3, door.w * 0.64, bh * 0.22);
      // Letrero de neón con el texto que elija la persona.
      const label = (o.sign || 'PUB').trim();
      const signW = bw * 0.86;
      const signY = btop - bh * 0.36;
      let fs = bh * 0.3;
      ctx.font = `700 ${fs}px Merriweather, Georgia, serif`;
      const tw = ctx.measureText(label).width;
      if (tw > signW) {
        fs *= signW / tw;
        ctx.font = `700 ${fs}px Merriweather, Georgia, serif`;
      }
      // Parpadeo ocasional, como un neón viejo.
      const flick = Math.sin(t * 0.0013) > 0.985 ? 0.35 : 1;
      ctx.fillStyle = '#120a08';
      ctx.fillRect(bx + bw / 2 - signW / 2 - 10, signY - fs * 0.85, signW + 20, fs * 1.25);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      ctx.shadowColor = '#ff6a2b';
      ctx.shadowBlur = 22 * flick;
      ctx.fillStyle = flick < 1 ? '#7a3a1c' : '#ffd9a8';
      ctx.fillText(label, bx + bw / 2, signY);
      ctx.shadowBlur = 0;
      ctx.textAlign = 'start';

      // Calle mojada: reflejos alargados de las ventanas y las farolas.
      const road = ctx.createLinearGradient(0, street, 0, H);
      road.addColorStop(0, '#0d1018');
      road.addColorStop(1, '#05060a');
      ctx.fillStyle = road;
      ctx.fillRect(0, street, W, H - street);
      ctx.globalCompositeOperation = 'lighter';
      for (const b of near) {
        const g = ctx.createLinearGradient(0, street, 0, H);
        g.addColorStop(0, 'rgba(255,200,120,0.05)');
        g.addColorStop(1, 'rgba(255,200,120,0)');
        ctx.fillStyle = g;
        ctx.fillRect(b.x * W + b.w * W * 0.4, street, b.w * W * 0.2, (H - street) * (0.5 + b.h));
      }
      for (const lx of lamps) {
        const x = lx * W;
        const top = street - H * 0.24;
        ctx.fillStyle = 'rgba(30,34,44,1)';
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillRect(x - 2, top, 4, street - top);
        ctx.globalCompositeOperation = 'lighter';
        const cone = ctx.createRadialGradient(x, top, 0, x, top, H * 0.35);
        cone.addColorStop(0, 'rgba(255,220,150,0.55)');
        cone.addColorStop(0.15, 'rgba(255,210,140,0.16)');
        cone.addColorStop(1, 'rgba(255,210,140,0)');
        ctx.fillStyle = cone;
        ctx.fillRect(x - H * 0.35, top - H * 0.35, H * 0.7, H * 0.7);
        const refl = ctx.createLinearGradient(0, street, 0, H);
        refl.addColorStop(0, 'rgba(255,214,150,0.35)');
        refl.addColorStop(1, 'rgba(255,214,150,0)');
        ctx.fillStyle = refl;
        ctx.fillRect(x - 10, street, 20, H - street);
      }

      const barRefl = ctx.createLinearGradient(0, street, 0, H);
      barRefl.addColorStop(0, `rgba(255,150,70,${(0.22 * glow).toFixed(3)})`);
      barRefl.addColorStop(1, 'rgba(255,150,70,0)');
      ctx.fillStyle = barRefl;
      ctx.fillRect(bx + bw * 0.06, street, bw * 0.88, (H - street) * 0.9);

      // Alguien cruza con paraguas (y su reflejo en el asfalto).
      const cycle = 46_000;
      const k = (t % cycle) / cycle;
      const px = (-0.08 + k * 1.16) * W;
      const s = Math.max(0.9, H / 620);
      const feet = street + 6 * s;
      const step = Math.sin(t * 0.009);
      const umbrella = '#ffd21f'; // siempre amarillo
      for (const mirror of [1, -1]) {
        ctx.save();
        ctx.globalCompositeOperation = 'source-over';
        ctx.translate(px, feet);
        ctx.scale(s, mirror * s);
        ctx.globalAlpha = mirror === 1 ? 1 : 0.22;
        ctx.strokeStyle = '#0a0b10';
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(0, -38);
        ctx.lineTo(-6 * step, 0);
        ctx.moveTo(0, -38);
        ctx.lineTo(6 * step, 0);
        ctx.stroke();
        ctx.fillStyle = '#0a0b10';
        ctx.beginPath();
        ctx.roundRect(-9, -78, 18, 44, 7);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(0, -86, 7.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#2a2d36';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(4, -70);
        ctx.lineTo(4, -112);
        ctx.stroke();
        // Copa del paraguas con bordes festoneados.
        ctx.fillStyle = umbrella;
        ctx.shadowColor = umbrella;
        ctx.shadowBlur = mirror === 1 ? 18 : 0;
        ctx.beginPath();
        ctx.moveTo(-34, -104);
        ctx.quadraticCurveTo(4, -150, 42, -104);
        for (let i = 0; i < 4; i++) {
          const x0 = 42 - i * 19;
          ctx.quadraticCurveTo(x0 - 9.5, -112, x0 - 19, -104);
        }
        ctx.fill();
        ctx.restore();
      }

      // Lluvia: gotas inclinadas, más largas y brillantes cerca.
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineCap = 'round';
      for (const d of drops) {
        const y = ((d.y + (t * 0.0009 * d.v) / (H / 900)) % 1.1) * H * 1.05 - H * 0.05;
        const x = (d.x + y / H / 7) * W;
        const len = d.l * (0.5 + d.z);
        ctx.strokeStyle = `rgba(190,210,255,${(0.12 + d.z * 0.28).toFixed(3)})`;
        ctx.lineWidth = 0.6 + d.z;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x - len / 7, y - len);
        ctx.stroke();
      }
      // Salpicaduras en el asfalto.
      for (const sp of splashes) {
        const ph = (t * 0.0012 + sp.ph) % 1;
        const x = sp.x * W;
        const y = street + 6 + sp.y * (H - street - 10);
        ctx.strokeStyle = `rgba(200,215,255,${(0.35 * (1 - ph)).toFixed(3)})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(x, y, 2 + ph * 14, 0.6 + ph * 3.5, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalCompositeOperation = 'source-over';
    },
  };
};

/** Ciudad de noche bañada por las luces rojas y azules de una patrulla. */
const sirens: SceneFactory = (ctx, w, h, p) => {
  let W = w;
  let H = h;
  const RED = '#ff1f3d';
  const BLUE = '#2a63ff';
  const far = skyline(41, 40, 0.3, 0.6);
  const near = skyline(73, 30, 0.35, 0.72);
  const r = rng(9);
  const motes = Array.from({ length: 70 }, () => ({ x: r(), y: r(), v: 0.2 + r() * 0.6, s: 1 + r() * 3, c: r() < 0.5 }));
  /** Destellos dobles, como una barra de luces real: rojo y luego azul. */
  const flash = (t: number, offset: number) => {
    const ph = (((t / 900 + offset) % 1) + 1) % 1;
    const pulse = (a: number) => Math.max(0, 1 - Math.abs(ph - a) / 0.06);
    return Math.min(1, pulse(0.05) + pulse(0.2));
  };
  return {
    resize(nw, nh) {
      W = nw;
      H = nh;
    },
    frame(t) {
      const street = H * 0.8;
      const red = flash(t, 0);
      const blue = flash(t, 0.5);
      ctx.globalCompositeOperation = 'source-over';
      const sky = ctx.createLinearGradient(0, 0, 0, street);
      sky.addColorStop(0, '#04050a');
      sky.addColorStop(1, '#0d1020');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H);
      drawSkyline(ctx, W, street, H, far, '#0a0c16', (hv) => (hv < 0.18 ? alpha(p.colors[2], 0.25) : null), t, 0.7);
      drawSkyline(ctx, W, street, H, near, '#06070d', (hv) => alpha(hv < 0.15 ? p.colors[2] : '#ffe2a8', 0.35 + hv), t);
      ctx.fillStyle = '#050609';
      ctx.fillRect(0, street, W, H - street);

      // Las luces lavan la ciudad: rojo a la izquierda, azul a la derecha.
      ctx.globalCompositeOperation = 'lighter';
      const cx = W * 0.5;
      const cy = street - H * 0.02;
      for (const [col, k, side] of [
        [RED, red, -1],
        [BLUE, blue, 1],
      ] as const) {
        if (k <= 0.01) continue;
        const gx = cx + side * W * 0.12;
        const g = ctx.createRadialGradient(gx, cy, 0, gx, cy, W * 0.75);
        g.addColorStop(0, alpha(col, 0.55 * k));
        g.addColorStop(0.25, alpha(col, 0.22 * k));
        g.addColorStop(1, alpha(col, 0));
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
      }
      // Haces giratorios desde la barra de luces.
      const ang = t * 0.0032;
      for (const [col, a0] of [
        [RED, 0],
        [BLUE, Math.PI],
      ] as const) {
        const a = ang + a0;
        const dir = Math.cos(a);
        const len = W * 0.9;
        const spread = 0.12;
        const k = 0.18 + 0.25 * Math.max(0, Math.sin(a));
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, len);
        g.addColorStop(0, alpha(col, k));
        g.addColorStop(1, alpha(col, 0));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        const tilt = -0.25;
        ctx.lineTo(cx + Math.cos(tilt - spread) * len * dir, cy + Math.sin(tilt - spread) * len);
        ctx.lineTo(cx + Math.cos(tilt + spread) * len * dir, cy + Math.sin(tilt + spread) * len);
        ctx.closePath();
        ctx.fill();
      }
      // Reflejo en el asfalto mojado.
      for (const [col, k, side] of [
        [RED, red, -1],
        [BLUE, blue, 1],
      ] as const) {
        if (k <= 0.01) continue;
        const rx = cx + side * W * 0.1;
        const g = ctx.createRadialGradient(rx, street, 0, rx, street, W * 0.3);
        g.addColorStop(0, alpha(col, 0.45 * k));
        g.addColorStop(1, alpha(col, 0));
        ctx.fillStyle = g;
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, street, W, H - street);
        ctx.clip();
        ctx.fillRect(rx - W * 0.3, street, W * 0.6, H - street);
        ctx.restore();
      }

      // La patrulla, de perfil, con la barra de luces encendida.
      ctx.globalCompositeOperation = 'source-over';
      const s = Math.max(0.8, H / 800);
      ctx.save();
      ctx.translate(cx, street + 4 * s);
      ctx.scale(s, s);
      ctx.fillStyle = '#020306';
      ctx.beginPath();
      ctx.moveTo(-120, -8);
      ctx.lineTo(-112, -36);
      ctx.lineTo(-62, -40);
      ctx.lineTo(-38, -66);
      ctx.lineTo(40, -66);
      ctx.lineTo(70, -40);
      ctx.lineTo(116, -34);
      ctx.lineTo(122, -8);
      ctx.closePath();
      ctx.fill();
      for (const wx of [-74, 78]) {
        ctx.beginPath();
        ctx.arc(wx, -8, 17, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = alpha(RED, 0.25 + 0.75 * red);
      ctx.shadowColor = RED;
      ctx.shadowBlur = 30 * red;
      ctx.fillRect(-26, -74, 24, 8);
      ctx.fillStyle = alpha(BLUE, 0.25 + 0.75 * blue);
      ctx.shadowColor = BLUE;
      ctx.shadowBlur = 30 * blue;
      ctx.fillRect(2, -74, 24, 8);
      ctx.restore();

      // Polvo y lluvia fina que brillan con las luces.
      ctx.globalCompositeOperation = 'lighter';
      for (const m of motes) {
        const y = (((m.y - t * 0.00004 * m.v) % 1) + 1) % 1;
        const k = m.c ? red : blue;
        ctx.fillStyle = alpha(m.c ? RED : BLUE, 0.15 + 0.6 * k);
        ctx.beginPath();
        ctx.arc(m.x * W, y * street, m.s, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';
    },
  };
};

const FACTORIES: Record<SceneName, SceneFactory> = { synthwave, warp, globe, waves, cubes, plexus, aurora, rain, sirens };

export interface Runner {
  stop(): void;
  update(opts: Partial<RunnerOpts>): void;
}

export interface RunnerOpts {
  /** Texto del letrero de la escena Lluvia. */
  sign?: string;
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
    scene = FACTORIES[opts.scene](ctx, w, h, PALETTES[opts.palette], { sign: opts.sign ?? '' });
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
      const rebuild =
        (next.scene && next.scene !== opts.scene) ||
        (next.palette && next.palette !== opts.palette) ||
        (next.sign !== undefined && next.sign !== opts.sign);
      opts = { ...opts, ...next };
      if (rebuild) build();
      cancelAnimationFrame(raf);
      raf = 0;
      kick();
    },
  };
}
