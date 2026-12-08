/**
 * Fondos personales: imágenes que la persona guarda en la carpeta `personal/` del proyecto.
 * Esa carpeta está en .gitignore y fuera del zip de la tienda; solo existe en su equipo.
 * `npm run build` la copia a dist/personal/ y define __TESSERA_PERSONAL__.
 */
import { signal } from '@preact/signals';
import { isCssColor } from './url';

export type PersonalFx = 'rain' | 'sirens' | 'lights' | 'none';

export interface PersonalBg {
  id: string;
  name: string;
  url: string;
  fit: 'cover' | 'contain';
  /** 0 = pegada a la izquierda, 1 = a la derecha. */
  align: number;
  /** Color de relleno, o 'auto' para tomarlo de la esquina de la imagen. */
  background: string;
  crop: { x: number; y: number; w: number; h: number };
  /** Tamaño de bloque del pixel art; 0 = foto normal. */
  pixel: number;
  /** Las zonas claras titilan como luces. */
  twinkle: boolean;
  fx: PersonalFx;
}

export const personalBgs = signal<PersonalBg[]>([]);

const num = (v: unknown, min: number, max: number, d: number) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : d;

/** Valida una entrada de backgrounds.json; devuelve null si no sirve. */
export function parsePersonal(v: unknown, base: string): PersonalBg | null {
  if (!v || typeof v !== 'object') return null;
  const o = v as Record<string, unknown>;
  if (typeof o.id !== 'string' || !/^[a-z0-9-]{1,40}$/.test(o.id)) return null;
  if (typeof o.image !== 'string' || !/^[\w.-]{1,80}\.(png|jpe?g|webp|avif|gif)$/i.test(o.image)) return null;
  const c = (o.crop ?? {}) as Record<string, unknown>;
  const crop = { x: num(c.x, 0, 0.9, 0), y: num(c.y, 0, 0.9, 0), w: num(c.w, 0.1, 1, 1), h: num(c.h, 0.1, 1, 1) };
  crop.w = Math.min(crop.w, 1 - crop.x);
  crop.h = Math.min(crop.h, 1 - crop.y);
  const fit = o.fit === 'contain' ? 'contain' : 'cover';
  return {
    id: o.id,
    name: typeof o.name === 'string' && o.name.trim() ? o.name.trim().slice(0, 40) : o.id,
    url: base + o.image,
    fit,
    align: num(o.align, 0, 1, 0.5),
    background: o.background === 'auto' || (typeof o.background === 'string' && isCssColor(o.background)) ? o.background : '#000',
    crop,
    pixel: Math.round(num(o.pixel, 0, 16, 0)),
    twinkle: typeof o.twinkle === 'boolean' ? o.twinkle : fit === 'cover',
    fx: o.fx === 'rain' || o.fx === 'sirens' || o.fx === 'lights' ? o.fx : 'none',
  };
}

let loaded = false;

export function loadPersonal() {
  if (loaded || !__TESSERA_PERSONAL__) return;
  loaded = true;
  const base = chrome.runtime.getURL('personal/');
  fetch(base + 'backgrounds.json')
    .then((r) => (r.ok ? r.json() : []))
    .then((list: unknown) => {
      if (!Array.isArray(list)) return;
      const seen = new Set<string>();
      personalBgs.value = list
        .map((x) => parsePersonal(x, base))
        .filter((b): b is PersonalBg => !!b && !seen.has(b.id) && !!seen.add(b.id));
    })
    .catch(() => {});
}
