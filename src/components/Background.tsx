import { signal } from '@preact/signals';
import { useEffect, useRef } from 'preact/hooks';
import { WALLPAPER_KEY } from '../keys';
import { settings } from '../store';
import type { SceneName } from '../types';
import { loadWallpaper } from '../wallpaper';
import type { Runner } from '../backgrounds/scenes';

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
  const isScene = kind !== 'none' && kind !== 'image';

  useEffect(() => {
    if (kind === 'image') ensureWallpaper();
  }, [kind]);

  // La escena se carga bajo demanda: quien no usa fondos no paga su peso.
  useEffect(() => {
    if (!isScene || !s) return;
    let cancelled = false;
    const opts = { scene: kind as SceneName, palette: s.bgPalette, speed: s.bgSpeed, animate: s.bgAnimate };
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
  }, [isScene, kind, s?.bgPalette, s?.bgSpeed, s?.bgAnimate]);

  useEffect(() => {
    if (!isScene && runner.current) {
      runner.current.stop();
      runner.current = null;
    }
  }, [isScene]);
  useEffect(() => () => runner.current?.stop(), []);

  if (!s || kind === 'none') return null;
  const img = kind === 'image' ? wallpaper.value : null;

  return (
    <div class="bg-layer" aria-hidden="true">
      {isScene && <canvas ref={canvas} class="bg-canvas" />}
      {kind === 'image' &&
        (img ? (
          <div class="bg-image" style={{ backgroundImage: `url("${img}")`, filter: s.bgBlur ? `blur(${s.bgBlur}px)` : undefined }} />
        ) : (
          <div class="bg-image bg-image-empty" />
        ))}
      <div class="bg-dim" style={{ background: `rgba(0,0,0,${s.bgDim / 100})` }} />
    </div>
  );
}
