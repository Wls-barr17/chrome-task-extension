import { describe, expect, it } from 'vitest';
import { parsePersonal } from '../../src/personal';

const base = 'chrome-extension://x/personal/';

describe('fondos personales', () => {
  it('acepta una entrada válida y completa los valores por defecto', () => {
    const b = parsePersonal({ id: 'pub', image: 'pub.webp', fx: 'rain', pixel: 99 }, base);
    expect(b).toMatchObject({ id: 'pub', name: 'pub', url: base + 'pub.webp', fit: 'cover', pixel: 16, twinkle: true, fx: 'rain' });
  });

  it('rechaza ids o archivos peligrosos', () => {
    expect(parsePersonal({ id: 'Bad Id', image: 'a.png' }, base)).toBeNull();
    expect(parsePersonal({ id: 'a', image: '../secret.png' }, base)).toBeNull();
    expect(parsePersonal({ id: 'a', image: 'x.svg' }, base)).toBeNull();
    expect(parsePersonal({ id: 'a', image: 'javascript:alert(1)' }, base)).toBeNull();
  });

  it('sanea color, recorte y efecto', () => {
    const b = parsePersonal(
      { id: 'a', image: 'a.jpg', background: 'red;background:url(x)', crop: { x: 0.5, w: 1 }, fx: 'boom', fit: 'contain' },
      base,
    )!;
    expect(b.background).toBe('#000');
    expect(b.crop.w).toBe(0.5);
    expect(b.fx).toBe('none');
    expect(b.twinkle).toBe(false);
  });
});
