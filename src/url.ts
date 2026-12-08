/** Devuelve la URL normalizada para comparar duplicados, o null si no es válida. */
export function normalizeUrl(raw: string): string | null {
  let u: URL;
  try {
    u = new URL(raw.trim());
  } catch {
    return null;
  }
  const host = u.hostname.toLowerCase().replace(/^www\./, '');
  const port = u.port && !isDefaultPort(u.protocol, u.port) ? `:${u.port}` : '';
  const path = u.pathname.replace(/\/+$/, '');
  const params = [...u.searchParams.entries()].filter(([k]) => !/^utm_/i.test(k)).sort(([a], [b]) => a.localeCompare(b));
  const query = params.length ? '?' + new URLSearchParams(params).toString() : '';
  const proto = u.protocol === 'http:' ? 'https:' : u.protocol;
  return `${proto}//${host}${port}${path}${query}`;
}

function isDefaultPort(protocol: string, port: string) {
  return (protocol === 'http:' && port === '80') || (protocol === 'https:' && port === '443');
}

/** Convierte texto pegado en una URL abrible, o null si no parece una URL. */
export function parseUserUrl(text: string): string | null {
  const s = text.trim();
  if (!s || /\s/.test(s)) return null;
  const withProto = /^[a-z][a-z0-9+.-]*:/i.test(s) ? s : `https://${s}`;
  try {
    const u = new URL(withProto);
    if (!['http:', 'https:', 'chrome:', 'file:', 'ftp:', 'edge:', 'brave:'].includes(u.protocol)) {
      return null;
    }
    if ((u.protocol === 'http:' || u.protocol === 'https:') && !u.hostname.includes('.') && u.hostname !== 'localhost') {
      return null;
    }
    return u.toString();
  } catch {
    return null;
  }
}

export function hostnameOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

/** Título legible a partir de una URL: "github.com" → "Github". */
export function titleFromUrl(url: string): string {
  const host = hostnameOf(url);
  const parts = host.split('.');
  const main = parts.length > 2 ? parts[parts.length - 2] : parts[0];
  if (!main) return url;
  return main.charAt(0).toUpperCase() + main.slice(1);
}

/** Color estable derivado del dominio, para la letra de respaldo. */
export function colorFromString(s: string): string {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  const hue = h % 360;
  return `hsl(${hue} 55% 45%)`;
}

export function initialOf(title: string, url: string): string {
  const src = title.trim() || hostnameOf(url);
  const ch = [...src][0] ?? '?';
  return ch.toUpperCase();
}
