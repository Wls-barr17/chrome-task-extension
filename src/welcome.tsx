import { render } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import './styles/fonts.css';
import './styles/welcome.css';
import { lang, t } from './i18n';
import { init, flushSave, update } from './store';
import { PALETTES } from './backgrounds/palettes';
import { BG_PALETTES, SCENES, type BgPalette, type SceneName } from './types';
import type { Runner } from './backgrounds/scenes';

document.documentElement.lang = lang;
document.title = t('welcomeTitle');
const es = lang === 'es';

/* Tablero de muestra que se arma tesela a tesela. */
const DEMO: { title: string; color: string; links: [string, string][] }[] = [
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
      ['El País', '#0a3a6b'],
    ],
  },
  {
    title: es ? 'Equipo' : 'Team',
    color: '#3d9bff',
    links: [
      ['Calendar', '#1a73e8'],
      ['Slack', '#4a154b'],
      ['Notion', '#111111'],
    ],
  },
];

function Board() {
  let i = 0;
  return (
    <div class="stage" aria-hidden="true">
      <div class="board">
        <div class="board-bar">
          <span class="tab on">{es ? 'Trabajo' : 'Work'}</span>
          <span class="tab">{es ? 'Estudio' : 'Study'}</span>
          <span class="tab">{es ? 'Ocio' : 'Fun'}</span>
          <span class="search">Ctrl K</span>
        </div>
        <div class="board-cols">
          {DEMO.map((col) => (
            <div class="bcol" style={{ '--c': col.color }} key={col.title}>
              <div class="bcol-head" style={{ '--i': i++ }}>
                {col.title}
              </div>
              {col.links.map(([name, c]) => (
                <div class="tile" style={{ '--i': i++ }} key={name}>
                  <b style={{ background: c }}>{name[0]}</b>
                  {name}
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function StepDrawing({ n }: { n: 1 | 2 | 3 }) {
  if (n === 1)
    return (
      <div class="draw draw-import" aria-hidden="true">
        <div class="folder">
          <span>▸ Dev</span>
          <span>▸ {es ? 'Diseño' : 'Design'}</span>
          <span class="sel">▾ {es ? 'Noticias' : 'News'}</span>
        </div>
        <span class="arrow">→</span>
        <div class="mini-col">
          <i />
          <i />
          <i />
        </div>
      </div>
    );
  if (n === 2)
    return (
      <div class="draw draw-drag" aria-hidden="true">
        <div class="mini-col">
          <i />
          <i class="ghost" />
          <i />
        </div>
        <div class="mini-col">
          <i />
          <i class="lifted" />
        </div>
      </div>
    );
  return (
    <div class="draw draw-find" aria-hidden="true">
      <div class="fake-search">
        <span>hub</span>
        <kbd>Ctrl K</kbd>
      </div>
      <div class="fake-hit">
        <b>G</b>GitHub <small>{es ? 'Trabajo' : 'Work'} › Dev</small>
      </div>
      <div class="fake-hit dim">
        <b>H</b>Hacker News
      </div>
    </div>
  );
}

function ScenePlayground() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const runner = useRef<Runner | null>(null);
  const [scene, setScene] = useState<SceneName>('synthwave');
  const [palette, setPalette] = useState<BgPalette>('green');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    let off = false;
    import('./backgrounds/scenes').then(({ runScene }) => {
      if (!off && canvas.current) runner.current = runScene(canvas.current, { scene, palette, speed: 1, animate: true, maxDpr: 1.25 });
    });
    return () => {
      off = true;
      runner.current?.stop();
    };
  }, []);
  useEffect(() => {
    runner.current?.update({ scene, palette });
    setSaved(false);
  }, [scene, palette]);

  const use = async () => {
    await init();
    update((d) => {
      d.settings.background = scene;
      d.settings.bgPalette = palette;
    });
    await flushSave();
    setSaved(true);
  };

  return (
    <div class="play">
      <canvas ref={canvas} class="play-canvas" aria-label={t(`bg_${scene}`)} role="img" />
      <div class="play-controls">
        <div class="chips" role="radiogroup" aria-label={t('bgSection')}>
          {SCENES.map((s) => (
            <button key={s} role="radio" aria-checked={s === scene} class={'chip' + (s === scene ? ' on' : '')} onClick={() => setScene(s)}>
              {t(`bg_${s}`)}
            </button>
          ))}
        </div>
        <div class="swatch-row" role="radiogroup" aria-label={t('bgColors')}>
          {BG_PALETTES.map((p) => (
            <button
              key={p}
              role="radio"
              aria-checked={p === palette}
              aria-label={t(`pal_${p}`)}
              title={t(`pal_${p}`)}
              class={'sw' + (p === palette ? ' on' : '')}
              style={{ background: `linear-gradient(135deg, ${PALETTES[p].colors.slice(0, 3).join(',')})` }}
              onClick={() => setPalette(p)}
            />
          ))}
        </div>
        <button class="lp-btn lp-btn-light" onClick={use}>
          {saved ? '✓ ' + t('lpBgUsed') : t('lpBgUse')}
        </button>
      </div>
    </div>
  );
}

function Welcome() {
  const version = chrome.runtime.getManifest?.().version ?? '';
  return (
    <>
      <header class="hero">
        <nav class="nav">
          <span class="brand">
            <img src="/icons/48.png" width={30} height={30} alt="" />
            Tessera
          </span>
          <a class="nav-link" href="newtab.html">
            {t('lpOpen')} →
          </a>
        </nav>
        <div class="hero-grid">
          <div class="hero-copy">
            <h1>{t('lpHeadline')}</h1>
            <p class="lead">{t('lpLead')}</p>
            <div class="cta">
              <a class="lp-btn lp-btn-light" href="newtab.html?import=1">
                {t('importMyBookmarks')}
              </a>
              <a class="lp-btn lp-btn-ghost" href="newtab.html">
                {t('lpOpen')}
              </a>
            </div>
            <p class="installed">{t('lpInstalled')}</p>
          </div>
          <Board />
        </div>
      </header>

      <section class="band keep">
        <div class="keep-copy">
          <h2>{t('lpKeepTitle')}</h2>
          <p>{t('lpKeepText')}</p>
          <ol>
            <li>{t('lpKeep1')}</li>
            <li>{t('lpKeep2')}</li>
          </ol>
        </div>
        <figure class="mock">
          <div class="mock-bubble">
            <img src="/icons/32.png" width={20} height={20} alt="" />
            <strong>{t('lpMockTitle')}</strong>
            <div class="mock-btns">
              <span class="mock-undo">{t('lpMockUndo')}</span>
              <span class="mock-keep">{t('lpMockKeep')}</span>
            </div>
          </div>
          <figcaption>{t('lpMockNote')}</figcaption>
        </figure>
      </section>

      <section class="band steps">
        <h2>{t('lpStepsTitle')}</h2>
        <div class="step-grid">
          {([1, 2, 3] as const).map((n) => (
            <article class="step" key={n}>
              <StepDrawing n={n} />
              <h3>{t(`lpStep${n}T`)}</h3>
              <p>{t(`lpStep${n}D`)}</p>
            </article>
          ))}
        </div>
      </section>

      <section class="band scenes">
        <div class="scenes-copy">
          <h2>{t('lpBgTitle')}</h2>
          <p>{t('lpBgText')}</p>
        </div>
        <ScenePlayground />
      </section>

      <section class="band privacy">
        <h2>{t('lpPrivTitle')}</h2>
        <div class="facts">
          {([1, 2, 3] as const).map((n) => (
            <p class="fact" key={n}>
              <span class="fact-n">{t(`lpPriv${n}N`)}</span>
              {t(`lpPriv${n}`)}
            </p>
          ))}
        </div>
      </section>

      <footer class="band foot">
        <span class="brand">
          <img src="/icons/32.png" width={22} height={22} alt="" />
          {t('lpFooter', version)}
        </span>
        <div class="cta">
          <a class="lp-btn lp-btn-dark" href="newtab.html?import=1">
            {t('importMyBookmarks')}
          </a>
          <a class="lp-btn lp-btn-outline" href="newtab.html">
            {t('lpOpen')}
          </a>
        </div>
      </footer>
    </>
  );
}

render(<Welcome />, document.getElementById('welcome')!);
