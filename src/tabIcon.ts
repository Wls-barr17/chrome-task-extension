/** Ícono y título de la pestaña de Tessera. */
import type { TabIcon } from './types';

export function emojiToDataUrl(emoji: string): string {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.font = '54px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(emoji, 32, 36);
  return c.toDataURL('image/png');
}

export function tabIconHref(icon: TabIcon): string {
  if (icon.kind === 'emoji') return emojiToDataUrl(icon.value);
  if (icon.kind === 'image') return icon.dataUrl;
  return '/icons/32.png';
}

export function applyTab(icon: TabIcon, title: string, fallbackTitle: string) {
  const href = tabIconHref(icon);
  let link = document.querySelector<HTMLLinkElement>('link[rel~="icon"]');
  if (!link) {
    link = document.createElement('link');
    link.rel = 'icon';
    document.head.appendChild(link);
  }
  if (link.href !== href) link.href = href;
  document.title = title.trim() || fallbackTitle;
  try {
    // Para que la próxima pestaña los muestre antes de cargar la app.
    localStorage.setItem('tessera:favicon', href);
    localStorage.setItem('tessera:title', document.title);
  } catch {}
}
