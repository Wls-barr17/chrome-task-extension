import { signal } from '@preact/signals';
import { useEffect, useRef } from 'preact/hooks';
import { WALLPAPER_KEY } from '../keys';
import { settings } from '../store';
import type { SceneName } from '../types';
import { loadWallpaper } from '../wallpaper';
import type { Runner } from '../backgrounds/scenes';
import type { PixelRunner } from '../backgrounds/pixelImage';
import type { PersonalRunner } from '../backgrounds/personalScene';
import { loadPersonal, personalBgs } from '../personal';

export const wallpaper = signal<string | null>(null);
let wallpaperLoaded = false;

function ensureWallpaper() {
  if (wallpaperLoaded) return;
  wallpaperLoaded = true;
  void loadWallpaper().then((w) => (wallpaper.value = w));
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes[WALLPAPER_KEY]) {
      const v = changes[WALLPAPER_KEY].newValue;
      wallpaper.value = typeof v === 'string' ? v : null;
    }
  });
}

/** Capa fija detrás del tablero: escena 3D animada o wallpaper propio. */
export function Background() {
  const s = settings.value;
  const canvas = useRef<HTMLCanvasElement>(null);
  const runner = useRef<Runner | null>(null);
  const kind = s?.background ?? 'none';
  const isScene = kind !== 'none' && kind !== 'image' && kind !== 'personal';

  useEffect(() => {
    if (kind === 'image') ensureWallpaper();
  }, [kind]);

  // La escena se carga bajo demanda: quien no usa fondos no paga su peso.
  useEffect(() => {
    if (!isScene || !s) return;
    let cancelled = false;
    const opts = { scene: kind as SceneName, palette: s.bgPalette, speed: s.bgSpeed, animate: s.bgAnimate, sign: s.bgSign };
    if (runner.current) {
      runner.current.update(opts);
      return;
    }
    import('../backgrounds/scenes')
      .then(({ runScene }) => {
        if (cancelled || !canvas.current) return;
        runner.current = runScene(canvas.current, opts);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [isScene, kind, s?.bgPalette, s?.bgSpeed, s?.bgAnimate, s?.bgSign]);

  useEffect(() => {
    if (!isScene && runner.current) {
      runner.current.stop();
      runner.current = null;
    }
  }, [isScene]);
  useEffect(() => () => runner.current?.stop(), []);

  // Fondo personal (carpeta personal/): pixel art, paralaje 3D y efecto animado.
  const personal = kind === 'personal' ? personalBgs.value.find((b) => b.id === s?.bgPersonal) : undefined;
  const perCanvas = useRef<HTMLCanvasElement>(null);
  const perRunner = useRef<PersonalRunner | null>(null);
  useEffect(() => {
    if (kind === 'personal') loadPersonal();
  }, [kind]);
  useEffect(() => {
    if (!personal || !s) return;
    let cancelled = false;
    import('../backgrounds/personalScene')
      .then(({ runPersonal }) => {
        if (!cancelled && perCanvas.current)
          perRunner.current = runPersonal(perCanvas.current, personal, { animate: s.bgAnimate, speed: s.bgSpeed });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
      perRunner.current?.stop();
      perRunner.current = null;
    };
  }, [personal]);
  useEffect(() => {
    if (s) perRunner.current?.update({ animate: s.bgAnimate, speed: s.bgSpeed });
  }, [s?.bgAnimate, s?.bgSpeed]);

  // Wallpaper en pixel art: se dibuja en un canvas propio.
  const img = kind === 'image' ? wallpaper.value : null;
  const pixel = kind === 'image' && img ? (s?.bgPixel ?? 0) : 0;
  const pixCanvas = useRef<HTMLCanvasElement>(null);
  const pixRunner = useRef<PixelRunner | null>(null);
  useEffect(() => {
    pixRunner.current?.stop();
    pixRunner.current = null;
    if (!pixel || !img) return;
    let cancelled = false;
    import('../backgrounds/pixelImage')
      .then(({ runPixelImage }) => {
        if (!cancelled && pixCanvas.current) pixRunner.current = runPixelImage(pixCanvas.current, img, pixel);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
      pixRunner.current?.stop();
      pixRunner.current = null;
    };
  }, [img, pixel > 0]);
  useEffect(() => {
    if (pixel) pixRunner.current?.update({ pixel });
  }, [pixel]);

  // Inclinación 3D siguiendo el puntero.
  const tiltRef = useRef<HTMLDivElement>(null);
  const tilt = ((kind === 'image' && !!img) || !!personal) && !!s?.bgTilt;
  useEffect(() => {
    if (!tilt || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let raf = 0;
    const onMove = (e: PointerEvent) => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const el = tiltRef.current;
        if (!el) return;
        const x = e.clientX / innerWidth - 0.5;
        const y = e.clientY / innerHeight - 0.5;
        el.style.setProperty('--ry', `${(x * 7).toFixed(2)}deg`);
        el.style.setProperty('--rx', `${(-y * 5).toFixed(2)}deg`);
        el.style.setProperty('--px', `${(-x * 18).toFixed(1)}px`);
        el.style.setProperty('--py', `${(-y * 12).toFixed(1)}px`);
      });
    };
    addEventListener('pointermove', onMove, { passive: true });
    return () => {
      removeEventListener('pointermove', onMove);
      cancelAnimationFrame(raf);
    };
  }, [tilt]);

  if (!s || kind === 'none') return null;
  const blur = s.bgBlur ? `blur(${s.bgBlur}px)` : undefined;

  return (
    <div class="bg-layer" aria-hidden="true">
      {isScene && <canvas ref={canvas} class="bg-canvas" />}
      {kind === 'personal' &&
        (personal ? (
          <div ref={tiltRef} class={'bg-tilt' + (tilt ? ' on' : '')}>
            <canvas ref={perCanvas} class="bg-image bg-personal" />
          </div>
        ) : (
          <div class="bg-image bg-image-empty" />
        ))}
      {kind === 'image' &&
        (img ? (
          <div ref={tiltRef} class={'bg-tilt' + (tilt ? ' on' : '')}>
            {pixel ? (
              <canvas ref={pixCanvas} class="bg-image bg-pixel" style={{ filter: blur }} />
            ) : (
              <div class="bg-image" style={{ backgroundImage: `url("${img}")`, filter: blur }} />
            )}
          </div>
        ) : (
          <div class="bg-image bg-image-empty" />
        ))}
      <div class="bg-dim" style={{ background: `rgba(0,0,0,${s.bgDim / 100})` }} />
    </div>
  );
}
