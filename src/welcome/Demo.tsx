/**
 * Demo animada de la portada: un puntero recorre Tessera y muestra, en un bucle de ~30 s,
 * todo lo que hace: importar, arrastrar, buscar, tema, fondo 3D y pestaña.
 * Con "reducir movimiento" no se reproduce sola: los capítulos muestran el resultado de cada paso.
 */
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { lang, t } from '../i18n';
import type { Runner } from '../backgrounds/scenes';
import type { BgPalette, SceneName } from '../types';

const es = lang === 'es';
const W = 720;
const H = 470;

type Link = [name: string, color: string];
interface Col {
  title: string;
  color: string;
  links: Link[];
}
interface DS {
  cols: Col[] | null;
  importOpen: boolean;
  checked: number[];
  drag: string | null;
  searchOpen: boolean;
  query: string;
  toast: string | null;
  settingsOpen: boolean;
  dark: boolean;
  bg: SceneName | 'none';
  palette: BgPalette;
  tabEditing: boolean;
  tabEmoji: string | null;
  tabTitle: string;
}

const FOLDERS: Col[] = [
  {
    title: 'Dev',
    color: '#21e07a',
    links: [
      ['GitHub', '#24292f'],
      ['MDN', '#1b5ad6'],
      ['Vite', '#8b5cf6'],
      ['Can I use', '#c35b1b'],
    ],
  },
  {
    title: es ? 'Diseño' : 'Design',
    color: '#ffc61a',
    links: [
      ['Figma', '#a259ff'],
      ['Dribbble', '#ea4c89'],
      ['Coolors', '#0066ff'],
    ],
  },
  {
    title: es ? 'Noticias' : 'News',
    color: '#ff3b5c',
    links: [
      ['BBC', '#bb1919'],
      ['Hacker News', '#ff6600'],
      ['The Verge', '#5200ff'],
    ],
  },
];
const MOVED: Col[] = [
  { ...FOLDERS[0], links: FOLDERS[0].links.filter(([n]) => n !== 'Vite') },
  { ...FOLDERS[1], links: [...FOLDERS[1].links, ['Vite', '#8b5cf6']] },
  FOLDERS[2],
];
const TAB_TITLE = es ? 'Mi tablero' : 'My board';

const START: DS = {
  cols: null,
  importOpen: false,
  checked: [],
  drag: null,
  searchOpen: false,
  query: '',
  toast: null,
  settingsOpen: false,
  dark: false,
  bg: 'none',
  palette: 'green',
  tabEditing: false,
  tabEmoji: null,
  tabTitle: '',
};
/** Estado al empezar cada capítulo (y al terminar el anterior). */
const BASES: DS[] = [
  START,
  { ...START, cols: FOLDERS },
  { ...START, cols: MOVED },
  { ...START, cols: MOVED },
  { ...START, cols: MOVED, dark: true },
  { ...START, cols: MOVED, dark: true, bg: 'globe', palette: 'blue' },
];
const FINAL: DS = { ...BASES[5], tabEmoji: '🚀', tabTitle: TAB_TITLE };
const CHAPTERS = 6;

class Cancel extends Error {}

/** Centro de un elemento en coordenadas de la pantalla de la demo (inmune a transform/scale). */
function centerOf(el: HTMLElement, root: HTMLElement) {
  let x = el.offsetWidth / 2;
  let y = el.offsetHeight / 2;
  let n: HTMLElement | null = el;
  while (n && n !== root) {
    x += n.offsetLeft;
    y += n.offsetTop;
    n = n.offsetParent as HTMLElement | null;
  }
  return { x, y };
}

interface DemoProps {
  /** Avisa del capítulo en curso (para los subtítulos del video pitch). */
  onStep?: (i: number) => void;
  /** Reproduce un solo ciclo y llama a onDone (para grabar el video). */
  once?: boolean;
  onDone?: () => void;
  /** Oculta los botones de capítulos y pausa. */
  bare?: boolean;
}

export function Demo({ onStep, once, onDone, bare }: DemoProps = {}) {
  const reduce = !once && typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const [s, setS] = useState<DS>(reduce ? FINAL : START);
  const [step, setStep] = useState(reduce ? CHAPTERS - 1 : 0);
  const [cursor, setCursor] = useState({ x: W * 0.62, y: H * 0.78 });
  const [pressed, setPressed] = useState(false);
  const [clicks, setClicks] = useState(0);
  const [paused, setPaused] = useState(reduce);
  const [scale, setScale] = useState(1);
  const screen = useRef<HTMLDivElement>(null);
  const fit = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const runner = useRef<Runner | null>(null);
  const token = useRef(0);
  const pausedRef = useRef(paused);
  const offscreen = useRef(false);
  pausedRef.current = paused;

  const set = (patch: Partial<DS>) => setS((p) => ({ ...p, ...patch }));

  // Escala para que la pantalla de 720×470 quepa en cualquier ancho.
  useLayoutEffect(() => {
    const el = fit.current!;
    const ro = new ResizeObserver(() => setScale(Math.min(1, el.clientWidth / W)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Se detiene fuera de la vista y con la pestaña oculta.
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => (offscreen.current = !e.isIntersecting));
    io.observe(fit.current!);
    return () => io.disconnect();
  }, []);

  // Fondo 3D real dentro de la demo.
  useEffect(() => {
    if (s.bg === 'none') return;
    if (runner.current) {
      runner.current.update({ scene: s.bg, palette: s.palette });
      return;
    }
    let off = false;
    import('../backgrounds/scenes')
      .then(({ runScene }) => {
        if (!off && canvas.current && s.bg !== 'none')
          runner.current = runScene(canvas.current, { scene: s.bg, palette: s.palette, speed: 1, animate: !reduce, maxDpr: 1 });
      })
      .catch(() => {});
    return () => {
      off = true;
    };
  }, [s.bg, s.palette]);
  useEffect(() => () => runner.current?.stop(), []);

  const play = (from: number) => {
    const tok = ++token.current;
    const wait = async (ms: number) => {
      let left = ms;
      while (left > 0) {
        if (token.current !== tok) throw new Cancel();
        await new Promise((r) => setTimeout(r, 40));
        if (!pausedRef.current && !offscreen.current && !document.hidden) left -= 40;
      }
    };
    const move = async (key: string, ms = 700) => {
      await wait(60);
      const el = screen.current?.querySelector<HTMLElement>(`[data-d="${key}"]`);
      if (el && screen.current) setCursor(centerOf(el, screen.current));
      await wait(ms);
    };
    const click = async () => {
      setPressed(true);
      setClicks((n) => n + 1);
      await wait(140);
      setPressed(false);
      await wait(160);
    };
    const type = async (text: string, field: 'query' | 'tabTitle') => {
      for (let i = 1; i <= text.length; i++) {
        set({ [field]: text.slice(0, i) });
        await wait(110);
      }
    };

    const steps: (() => Promise<void>)[] = [
      // 1. Importar carpetas de favoritos
      async () => {
        await move('import-btn');
        await click();
        set({ importOpen: true });
        for (const i of [0, 1, 2]) {
          await move(`folder-${i}`, 450);
          await click();
          setS((p) => ({ ...p, checked: [...p.checked, i] }));
        }
        await move('import-go', 550);
        await click();
        set({ importOpen: false, cols: FOLDERS, checked: [] });
        await wait(1700);
      },
      // 2. Arrastrar para ordenar
      async () => {
        await move('tile-Vite');
        setPressed(true);
        set({ drag: 'Vite' });
        await wait(250);
        await move('drop-1', 900);
        setPressed(false);
        set({ drag: null, cols: MOVED });
        await wait(1100);
      },
      // 3. Buscar con Ctrl+K
      async () => {
        await move('search', 600);
        await click();
        set({ searchOpen: true });
        await wait(300);
        await type('hub', 'query');
        await move('hit-0', 550);
        await click();
        set({ searchOpen: false, query: '', toast: 'GitHub' });
        await wait(1100);
        set({ toast: null });
      },
      // 4. Tema propio
      async () => {
        await move('gear');
        await click();
        set({ settingsOpen: true });
        await move('theme-custom');
        await click();
        set({ dark: true });
        await wait(1200);
      },
      // 5. Fondos 3D
      async () => {
        set({ settingsOpen: true });
        await move('bg-synthwave');
        await click();
        set({ bg: 'synthwave', palette: 'green' });
        await wait(1500);
        await move('bg-globe', 550);
        await click();
        set({ bg: 'globe' });
        await wait(900);
        await move('pal-blue', 500);
        await click();
        set({ palette: 'blue' });
        await wait(1000);
        await move('close', 500);
        await click();
        set({ settingsOpen: false });
        await wait(1400);
      },
      // 6. Tu pestaña
      async () => {
        await move('tab-chip');
        await click();
        set({ tabEditing: true });
        await wait(300);
        set({ tabEmoji: '🚀' });
        await wait(300);
        await type(TAB_TITLE, 'tabTitle');
        await wait(400);
        set({ tabEditing: false });
        await move('rest', 900);
        await wait(2400);
      },
    ];

    void (async () => {
      try {
        let i = from;
        for (;;) {
          setStep(i);
          onStep?.(i);
          setS(BASES[i]);
          await wait(i === 0 ? 900 : 350);
          await steps[i]();
          i = (i + 1) % CHAPTERS;
          if (once && i === 0) {
            onDone?.();
            return;
          }
        }
      } catch (e) {
        if (!(e instanceof Cancel)) throw e;
      }
    })();
  };

  useEffect(() => {
    if (!reduce) play(0);
    return () => {
      token.current++;
    };
  }, []);

  const goTo = (i: number) => {
    setPressed(false);
    if (reduce) {
      token.current++;
      setStep(i);
      setS(i === CHAPTERS - 1 ? FINAL : BASES[i + 1]);
      return;
    }
    setPaused(false);
    play(i);
  };

  const hits = s.query
    ? (s.cols?.flatMap((c) => c.links.filter(([n]) => n.toLowerCase().includes(s.query)).map((l) => ({ l, c }))) ?? [])
    : [];

  return (
    <div class="demo">
      <div class="demo-fit" ref={fit} style={{ height: H * scale }}>
        <div
          ref={screen}
          class={'d-screen' + (s.dark ? ' dark' : '') + (s.bg !== 'none' ? ' has-bg' : '')}
          style={{ transform: `scale(${scale})` }}
          aria-hidden="true"
        >
          {/* barra del navegador */}
          <div class="d-chrome">
            <span class="d-dots">
              <i />
              <i />
              <i />
            </span>
            <span class={'d-tab' + (s.tabEditing ? ' editing' : '')} data-d="tab-chip">
              {s.tabEmoji ? <span class="d-tab-emoji">{s.tabEmoji}</span> : <img src="/icons/16.png" width={14} height={14} alt="" />}
              <span>{s.tabTitle || (es ? 'Nueva pestaña' : 'New Tab')}</span>
              {s.tabEditing && <span class="d-caret" />}
              <b>×</b>
            </span>
          </div>

          <div class="d-app">
            <canvas ref={canvas} class={'d-bg' + (s.bg !== 'none' ? ' on' : '')} />
            <div class="d-top">
              <span class="d-sheet">💼 {es ? 'Trabajo' : 'Work'}</span>
              <span class="d-sheet dim">🎓 {es ? 'Estudio' : 'Study'}</span>
              <span class="d-search" data-d="search">
                🔍 {es ? 'Buscar' : 'Search'} <kbd>Ctrl K</kbd>
              </span>
              <span class="d-gear" data-d="gear">
                ⚙
              </span>
            </div>

            {s.cols ? (
              <div class="d-cols">
                {s.cols.map((c, ci) => (
                  <div class="d-col" style={{ '--c': c.color }} key={c.title}>
                    <div class="d-col-head">{c.title}</div>
                    {c.links.map(([name, color], li) => (
                      <div
                        class={'d-tile' + (s.drag === name ? ' placeholder' : '')}
                        data-d={`tile-${name}`}
                        key={name}
                        style={{ '--i': ci * 4 + li }}
                      >
                        <b style={{ background: color }}>{name[0]}</b>
                        {name}
                      </div>
                    ))}
                    <div class="d-add" data-d={`drop-${ci}`}>
                      + {es ? 'enlace' : 'link'}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div class="d-empty">
                <strong>{es ? 'Esta hoja está vacía' : 'This sheet is empty'}</strong>
                <span class="d-btn primary" data-d="import-btn">
                  ⭐ {t('importMyBookmarks')}
                </span>
              </div>
            )}

            {s.importOpen && (
              <div class="d-modal">
                <strong>{es ? 'Importar favoritos' : 'Import bookmarks'}</strong>
                {FOLDERS.map((f, i) => (
                  <span class="d-folder" data-d={`folder-${i}`} key={f.title}>
                    <i class={s.checked.includes(i) ? 'on' : ''}>{s.checked.includes(i) ? '✓' : ''}</i>📁 {f.title}
                    <small>
                      {f.links.length} {es ? 'enlaces' : 'links'}
                    </small>
                  </span>
                ))}
                <span class="d-btn primary" data-d="import-go">
                  {es ? 'Importar' : 'Import'} {s.checked.length || ''}
                </span>
              </div>
            )}

            {s.searchOpen && (
              <div class="d-search-box">
                <div class="d-search-input">
                  🔍 {s.query}
                  <span class="d-caret" />
                </div>
                {hits.map(({ l, c }, i) => (
                  <div class={'d-hit' + (i === 0 ? ' on' : '')} data-d={`hit-${i}`} key={l[0]}>
                    <b style={{ background: l[1] }}>{l[0][0]}</b>
                    {l[0]}
                    <small>
                      {es ? 'Trabajo' : 'Work'} › {c.title}
                    </small>
                  </div>
                ))}
              </div>
            )}

            {s.toast && <div class="d-toast">↗ {s.toast}</div>}

            <div class={'d-panel' + (s.settingsOpen ? ' open' : '')}>
              <div class="d-panel-head">
                {es ? 'Ajustes' : 'Settings'}
                <span data-d="close">✕</span>
              </div>
              <small>{es ? 'TEMA' : 'THEME'}</small>
              <div class="d-row">
                <span class={'d-theme light' + (!s.dark ? ' on' : '')}>
                  <i />
                  {es ? 'Claro' : 'Light'}
                </span>
                <span class={'d-theme custom' + (s.dark ? ' on' : '')} data-d="theme-custom">
                  <i />
                  {es ? 'Propio' : 'Custom'}
                </span>
              </div>
              <small>{es ? 'FONDO' : 'BACKGROUND'}</small>
              <div class="d-row wrap">
                {(['none', 'synthwave', 'globe', 'cubes'] as const).map((b) => (
                  <span key={b} class={'d-chip' + (s.bg === b ? ' on' : '')} data-d={`bg-${b}`}>
                    {t(`bg_${b}`)}
                  </span>
                ))}
              </div>
              <div class="d-row">
                {(['green', 'blue', 'red', 'yellow'] as const).map((p) => (
                  <span key={p} class={'d-pal ' + p + (s.palette === p && s.bg !== 'none' ? ' on' : '')} data-d={`pal-${p}`} />
                ))}
              </div>
            </div>
          </div>

          {/* puntero */}
          {s.drag && (
            <div class="d-ghost" style={{ transform: `translate(${cursor.x - 50}px, ${cursor.y - 14}px) rotate(-4deg)` }}>
              <b style={{ background: '#8b5cf6' }}>V</b>Vite
            </div>
          )}
          <span class="d-rest" data-d="rest" />
          {clicks > 0 && <span class="d-ripple" key={clicks} style={{ left: cursor.x, top: cursor.y }} />}
          {!reduce && (
            <svg
              class={'d-cursor' + (pressed ? ' pressed' : '')}
              style={{ transform: `translate(${cursor.x}px, ${cursor.y}px)` }}
              width="26"
              height="26"
              viewBox="0 0 24 24"
            >
              <path
                d="M4 2l15 12.5-6.6.9 3.9 7.2-2.8 1.4-3.9-7.3L4 21z"
                fill="#0a0d18"
                stroke="#fff"
                stroke-width="1.6"
                stroke-linejoin="round"
              />
            </svg>
          )}
        </div>
      </div>

      <div class="demo-nav" hidden={bare}>
        <div class="chapters" role="group" aria-label={t('lpDemoLabel')}>
          {Array.from({ length: CHAPTERS }, (_, i) => (
            <button
              key={i}
              class={'chapter' + (i === step ? ' on' : '')}
              aria-current={i === step ? 'step' : undefined}
              onClick={() => goTo(i)}
            >
              <span class="chapter-n">{i + 1}</span>
              {t(`lpDemo${(i + 1) as 1 | 2 | 3 | 4 | 5 | 6}`)}
            </button>
          ))}
        </div>
        {!reduce && (
          <button
            class="demo-pause"
            onClick={() => setPaused((p) => !p)}
            aria-label={paused ? t('lpPlay') : t('lpPause')}
            title={paused ? t('lpPlay') : t('lpPause')}
          >
            {paused ? '▶' : '❚❚'}
          </button>
        )}
      </div>
    </div>
  );
}
