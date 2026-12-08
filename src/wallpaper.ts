import { isImageDataUrl } from './url';
/**
 * Wallpaper propio. Se guarda aparte en chrome.storage.local como data URL.
 * Las imágenes grandes se reducen (máx. 2560 px) para no gastar el espacio;
 * los GIF pequeños se guardan tal cual para conservar la animación.
 */
import { WALLPAPER_KEY } from './keys';

export const WALLPAPER_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/avif'];
const MAX_SIDE = 2560;
const KEEP_AS_IS_BYTES = 3 * 1024 * 1024;

export class WallpaperError extends Error {}

function readAsDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result as string);
    r.onerror = () => reject(r.error);
    r.readAsDataURL(file);
  });
}

export async function fileToWallpaper(file: File): Promise<string> {
  if (!WALLPAPER_TYPES.includes(file.type)) throw new WallpaperError('type');
  if (file.size > 25 * 1024 * 1024) throw new WallpaperError('size');
  if (file.type === 'image/gif' && file.size <= KEEP_AS_IS_BYTES) return readAsDataUrl(file);
  const bmp = await createImageBitmap(file).catch(() => {
    throw new WallpaperError('decode');
  });
  const scale = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
  if (scale === 1 && file.size <= KEEP_AS_IS_BYTES && file.type !== 'image/gif') return readAsDataUrl(file);
  const c = new OffscreenCanvas(Math.round(bmp.width * scale), Math.round(bmp.height * scale));
  c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height);
  const hasAlpha = file.type === 'image/png' || file.type === 'image/webp';
  const blob = await c.convertToBlob({ type: hasAlpha ? 'image/webp' : 'image/jpeg', quality: 0.88 });
  return readAsDataUrl(blob);
}

export async function loadWallpaper(): Promise<string | null> {
  const got = await chrome.storage.local.get(WALLPAPER_KEY);
  const v = got[WALLPAPER_KEY];
  return typeof v === 'string' && isImageDataUrl(v) ? v : null;
}

export async function saveWallpaper(dataUrl: string | null) {
  if (dataUrl) await chrome.storage.local.set({ [WALLPAPER_KEY]: dataUrl });
  else await chrome.storage.local.remove(WALLPAPER_KEY);
}

/** Ícono de pestaña a partir de una imagen: 64×64 PNG. */
export async function fileToTabIcon(file: File): Promise<string> {
  if (!WALLPAPER_TYPES.includes(file.type) && file.type !== 'image/svg+xml' && file.type !== 'image/x-icon')
    throw new WallpaperError('type');
  const bmp = await createImageBitmap(file).catch(() => {
    throw new WallpaperError('decode');
  });
  const c = new OffscreenCanvas(64, 64);
  const ctx = c.getContext('2d')!;
  const s = Math.min(64 / bmp.width, 64 / bmp.height);
  const w = bmp.width * s;
  const h = bmp.height * s;
  ctx.drawImage(bmp, (64 - w) / 2, (64 - h) / 2, w, h);
  return readAsDataUrl(await c.convertToBlob({ type: 'image/png' }));
}
