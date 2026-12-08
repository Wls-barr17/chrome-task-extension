import { useEffect, useState } from 'preact/hooks';
import { faviconUrl, isGenericFavicon } from '../favicon';
import { colorFromString, hostnameOf, initialOf } from '../url';
import { faviconNonce } from '../ui';
import type { Cell } from '../types';

/** Ícono de una celda: favicon de Chrome, emoji o letra sobre un color. */
export function CellIcon({ cell, size = 20 }: { cell: Cell; size?: number }) {
  const icon = cell.icon;
  if (icon.kind === 'emoji') {
    return (
      <span class="cell-icon cell-icon-emoji" style={{ fontSize: `${size * 0.9}px`, width: size, height: size }} aria-hidden="true">
        {icon.value}
      </span>
    );
  }
  if (icon.kind === 'letter') {
    return <Letter cell={cell} color={icon.color} size={size} />;
  }
  return <Favicon cell={cell} size={size} />;
}

function Letter({ cell, color, size }: { cell: Cell; color?: string; size: number }) {
  return (
    <span
      class="cell-icon cell-icon-letter"
      style={{ background: color || colorFromString(hostnameOf(cell.url)), width: size, height: size, fontSize: `${size * 0.55}px` }}
      aria-hidden="true"
    >
      {initialOf(cell.title, cell.url)}
    </span>
  );
}

function Favicon({ cell, size }: { cell: Cell; size: number }) {
  const nonce = faviconNonce.value[cell.id] ?? 0;
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [cell.url, nonce]);
  const src = faviconUrl(cell.url, size > 16 ? 32 : 16, nonce);
  if (failed || !src) return <Letter cell={cell} size={size} />;
  return (
    <img
      class="cell-icon"
      src={src}
      width={size}
      height={size}
      alt=""
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      onLoad={async (e) => {
        if (await isGenericFavicon(e.currentTarget as HTMLImageElement)) setFailed(true);
      }}
    />
  );
}
