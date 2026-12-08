/**
 * URL del ícono de un sitio desde la caché de Chrome (permiso "favicon").
 * No llama a servicios externos.
 */
export function faviconUrl(pageUrl: string, size = 32, nonce = 0): string {
  if (typeof chrome === 'undefined' || !chrome.runtime?.getURL) return '';
  const u = new URL(chrome.runtime.getURL('/_favicon/'));
  u.searchParams.set('pageUrl', pageUrl);
  u.searchParams.set('size', String(size));
  if (nonce) u.searchParams.set('r', String(nonce));
  return u.toString();
}

/**
 * Chrome devuelve un globo gris genérico de 16×16 cuando no tiene el ícono.
 * Lo detectamos comparando contra el ícono de una URL que no existe.
 */
let genericSignature: Promise<string | null> | null = null;

function signatureOf(img: HTMLImageElement): string | null {
  try {
    const c = document.createElement('canvas');
    c.width = 16;
    c.height = 16;
    const ctx = c.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0, 16, 16);
    const d = ctx.getImageData(0, 0, 16, 16).data;
    let sig = '';
    for (let i = 0; i < d.length; i += 16) sig += d[i].toString(16) + d[i + 3].toString(16);
    return sig;
  } catch {
    return null;
  }
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export function getGenericSignature() {
  if (!genericSignature) {
    genericSignature = loadImage(faviconUrl('https://tessera.invalid/', 32)).then((img) => (img ? signatureOf(img) : null));
  }
  return genericSignature;
}

/** true si la imagen cargada es el globo genérico (Chrome no tiene el ícono). */
export async function isGenericFavicon(img: HTMLImageElement): Promise<boolean> {
  const generic = await getGenericSignature();
  if (!generic) return false;
  return signatureOf(img) === generic;
}
