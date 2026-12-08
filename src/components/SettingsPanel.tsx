import { Fragment } from 'preact';
import { loadPersonal, personalBgs } from '../personal';
import { useEffect, useRef, useState } from 'preact/hooks';
import { DONATE_URL, PRIVACY_URL, RATE_AFTER_DAYS, REPO_URL, storeReviewUrl } from '../config';
import { t } from '../i18n';
import { backupFileName, exportJson, loadMeta, saveMeta, type Meta } from '../storage';
import { data, replaceAll, setSetting, update } from '../store';
import {
  BACKGROUNDS,
  BG_PALETTES,
  DENSITIES,
  FONTS,
  MAX_FONT_SIZE,
  MIN_FONT_SIZE,
  SHAPES,
  THEMES,
  type BackgroundKind,
  type CustomTheme,
  type SceneName,
  type Settings,
} from '../types';
import { importOpen, pickEmoji, settingsOpen, showToast } from '../ui';
import { parseAppData } from '../validate';
import { undoToast } from './undoToast';
import { FONT_FAMILIES, FONT_LABELS, THEME_PRESETS, codeToTheme, contrast, themeToCode } from '../theme';
import { PALETTES } from '../backgrounds/palettes';
import { WallpaperError, fileToTabIcon, fileToWallpaper, saveWallpaper } from '../wallpaper';
import { tabIconHref } from '../tabIcon';
import { wallpaper } from './Background';

type Tab = 'look' | 'bg' | 'tab' | 'data' | 'more';
const TABS: Tab[] = ['look', 'bg', 'tab', 'data', 'more'];

const set = <K extends keyof Settings>(k: K, v: Settings[K]) => setSetting(k, v);

function exportData() {
  const d = data.value;
  if (!d) return;
  const blob = new Blob([exportJson(d)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = backupFileName();
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  showToast(t('exported'));
}

async function importData(file: File) {
  let raw: unknown;
  try {
    raw = JSON.parse(await file.text());
  } catch {
    showToast(t('importJsonInvalid'), { kind: 'error' });
    return;
  }
  const parsed = parseAppData(raw);
  if (!parsed.ok) {
    showToast(t('importJsonError', parsed.error), { kind: 'error', ms: 8000 });
    return;
  }
  replaceAll(parsed.data, t('undoRestore'));
  undoToast(t('restored', parsed.data.sheets.length));
}

function imageError(e: unknown) {
  const code = e instanceof WallpaperError ? e.message : 'decode';
  showToast(code === 'type' ? t('imgBadType') : code === 'size' ? t('imgTooBig') : t('imgDecode'), { kind: 'error' });
}

// ---------- piezas ----------

function Seg<T extends string>(props: {
  value: T;
  options: readonly T[];
  label: (v: T) => string;
  onChange: (v: T) => void;
  name: string;
}) {
  return (
    <div class="seg" role="radiogroup">
      {props.options.map((o) => (
        <label key={o} class={'seg-opt' + (o === props.value ? ' on' : '')}>
          <input type="radio" name={props.name} checked={o === props.value} onChange={() => props.onChange(o)} />
          {props.label(o)}
        </label>
      ))}
    </div>
  );
}

function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label class="toggle">
      <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.currentTarget.checked)} />
      <span class="toggle-track" aria-hidden="true" />
      <span>{label}</span>
    </label>
  );
}

function Range(props: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onInput: (v: number) => void;
  id: string;
}) {
  return (
    <label class="field" for={props.id}>
      <span class="field-label">
        {props.label} <output>{props.value + (props.unit ?? '')}</output>
      </span>
      <input
        id={props.id}
        type="range"
        min={props.min}
        max={props.max}
        step={props.step ?? 1}
        value={props.value}
        onInput={(e) => props.onInput(Number(e.currentTarget.value))}
      />
    </label>
  );
}

// ---------- apariencia ----------

function ThemeSwatch({ theme, s }: { theme: string; s: Settings }) {
  if (theme === 'custom') {
    const c = s.customTheme;
    return (
      <span class="theme-swatch" aria-hidden="true">
        <i style={{ background: c.bg }} />
        <i style={{ background: c.surface }} />
        <i style={{ background: c.accent }} />
      </span>
    );
  }
  return (
    <span class="theme-swatch" aria-hidden="true">
      <i />
      <i />
      <i />
    </span>
  );
}

function CustomThemeEditor({ s }: { s: Settings }) {
  const c = s.customTheme;
  const [code, setCode] = useState('');
  const setC = (patch: Partial<CustomTheme>) => update((d) => void (d.settings.customTheme = { ...d.settings.customTheme, ...patch }));
  const textRatio = contrast(c.text, c.surface);
  const bgRatio = contrast(c.text, c.bg);
  const fields: [keyof CustomTheme, string][] = [
    ['bg', t('ctBg')],
    ['surface', t('ctSurface')],
    ['text', t('ctText')],
    ['accent', t('ctAccent')],
  ];
  return (
    <div class="custom-theme">
      <div class="field">
        <span class="field-label">{t('ctPresets')}</span>
        <div class="preset-row">
          {THEME_PRESETS.map((p) => (
            <button
              key={p.id}
              class="preset"
              title={t(`preset_${p.id}` as 'preset_matrix')}
              aria-label={t(`preset_${p.id}` as 'preset_matrix')}
              style={{ background: p.theme.bg, color: p.theme.text, borderColor: p.theme.accent }}
              onClick={() => setC(p.theme)}
            >
              <i style={{ background: p.theme.accent }} />
              {t(`preset_${p.id}` as 'preset_matrix')}
            </button>
          ))}
        </div>
      </div>
      <div class="field">
        <span class="field-label">{t('ctBase')}</span>
        <Seg
          name="ct-base"
          value={c.base}
          options={['dark', 'light'] as const}
          label={(v) => t(v === 'dark' ? 'theme_dark' : 'theme_light')}
          onChange={(v) => setC({ base: v })}
        />
      </div>
      <div class="color-grid">
        {fields.map(([k, label]) => (
          <label key={k} class="color-field" for={`ct-${k}`}>
            <input id={`ct-${k}`} type="color" value={c[k]} onInput={(e) => setC({ [k]: e.currentTarget.value })} />
            <span>
              {label}
              <code>{c[k]}</code>
            </span>
          </label>
        ))}
      </div>
      <p class={'contrast ' + (textRatio >= 4.5 && bgRatio >= 4.5 ? 'ok' : 'bad')} role="status">
        {textRatio >= 4.5 && bgRatio >= 4.5
          ? t('ctContrastOk', textRatio.toFixed(1))
          : t('ctContrastBad', Math.min(textRatio, bgRatio).toFixed(1))}
      </p>
      <div class="row-btns">
        <button
          class="btn btn-small"
          onClick={() =>
            navigator.clipboard
              .writeText(themeToCode(c))
              .then(() => showToast(t('ctCopied')))
              .catch(() => prompt(t('ctCopy'), themeToCode(c)))
          }
        >
          {t('ctCopy')}
        </button>
      </div>
      <form
        class="code-form"
        onSubmit={(e) => {
          e.preventDefault();
          const th = codeToTheme(code);
          if (!th) return showToast(t('ctBadCode'), { kind: 'error' });
          setC(th);
          setCode('');
          showToast(t('ctApplied'));
        }}
      >
        <input
          id="ct-code"
          class="input"
          placeholder={t('ctPastePh')}
          aria-label={t('ctPastePh')}
          value={code}
          onInput={(e) => setCode(e.currentTarget.value)}
        />
        <button class="btn btn-small" disabled={!code.trim()}>
          {t('ctApply')}
        </button>
      </form>
    </div>
  );
}

function LookTab({ s }: { s: Settings }) {
  return (
    <>
      <section class="panel-section">
        <h3>{t('theme')}</h3>
        <div class="theme-cards" role="radiogroup" aria-label={t('theme')}>
          {THEMES.map((th) => (
            <label key={th} class={'theme-card' + (s.theme === th ? ' on' : '')} data-preview={th}>
              <input type="radio" name="theme" checked={s.theme === th} onChange={() => set('theme', th)} />
              <ThemeSwatch theme={th} s={s} />
              {t(`theme_${th}`)}
            </label>
          ))}
        </div>
        {s.theme === 'custom' && <CustomThemeEditor s={s} />}
      </section>

      <section class="panel-section">
        <h3>{t('font')}</h3>
        <div class="font-list" role="radiogroup" aria-label={t('font')}>
          {FONTS.map((f) => (
            <label key={f} class={'font-opt' + (s.font === f ? ' on' : '')} style={{ fontFamily: FONT_FAMILIES[f] }}>
              <input type="radio" name="font" checked={s.font === f} onChange={() => set('font', f)} />
              <span class="font-name">{FONT_LABELS[f]}</span>
              <span class="font-sample">{t(`font_${f}`)} · Aa 123</span>
            </label>
          ))}
        </div>
        <Range
          id="font-size"
          label={t('fontSize')}
          value={s.fontSize}
          min={MIN_FONT_SIZE}
          max={MAX_FONT_SIZE}
          unit="px"
          onInput={(v) => set('fontSize', v)}
        />
      </section>

      <section class="panel-section">
        <h3>{t('layout')}</h3>
        <div class="field">
          <span class="field-label">{t('density')}</span>
          <Seg name="density" value={s.density} options={DENSITIES} label={(v) => t(`density_${v}`)} onChange={(v) => set('density', v)} />
        </div>
        <div class="field">
          <span class="field-label">{t('cellShape')}</span>
          <Seg name="shape" value={s.cellShape} options={SHAPES} label={(v) => t(`shape_${v}`)} onChange={(v) => set('cellShape', v)} />
        </div>
        <div class="field toggles">
          <Toggle checked={s.showClock} onChange={(v) => set('showClock', v)} label={t('showClock')} />
          <Toggle checked={s.showIcons} onChange={(v) => set('showIcons', v)} label={t('showIcons')} />
          <Toggle checked={s.showTitles} onChange={(v) => set('showTitles', v)} label={t('showTitles')} />
          <Toggle checked={s.showDomain} onChange={(v) => set('showDomain', v)} label={t('showDomain')} />
          <Toggle checked={s.openInNewTab} onChange={(v) => set('openInNewTab', v)} label={t('openInNewTabSetting')} />
        </div>
      </section>
    </>
  );
}

// ---------- fondo ----------

/** Miniatura viva de una escena (un cuadro fijo, sin animar). */
function SceneThumb({ scene, palette }: { scene: SceneName; palette: Settings['bgPalette'] }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let stop: (() => void) | undefined;
    let cancelled = false;
    import('../backgrounds/scenes')
      .then(({ runScene }) => {
        if (cancelled || !ref.current) return;
        const r = runScene(ref.current, { scene, palette, speed: 1, animate: false, maxDpr: 1 });
        stop = () => r.stop();
      })
      .catch(() => {
        // Sin miniatura si el módulo no carga (p. ej. tras actualizar la extensión con la pestaña abierta).
      });
    return () => {
      cancelled = true;
      stop?.();
    };
  }, [scene, palette]);
  return <canvas ref={ref} class="thumb-canvas" />;
}

function BgTab({ s }: { s: Settings }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const isScene = s.background !== 'none' && s.background !== 'image' && s.background !== 'personal';
  const isPersonal = s.background === 'personal';
  useEffect(() => loadPersonal(), []);

  const upload = async (f: File) => {
    setBusy(true);
    try {
      const url = await fileToWallpaper(f);
      await saveWallpaper(url);
      wallpaper.value = url;
      set('background', 'image');
      showToast(t('wallpaperSet'));
    } catch (e) {
      imageError(e);
    } finally {
      setBusy(false);
    }
  };

  const thumb = (k: Exclude<BackgroundKind, 'personal'>) => {
    if (k === 'none') return <span class="thumb-none" />;
    if (k === 'image')
      return wallpaper.value ? (
        <span class="thumb-img" style={{ backgroundImage: `url("${wallpaper.value}")` }} />
      ) : (
        <span class="thumb-upload">＋</span>
      );
    return <SceneThumb scene={k} palette={s.bgPalette} />;
  };

  return (
    <>
      <section class="panel-section">
        <h3>{t('bgSection')}</h3>
        <div class="bg-grid" role="radiogroup" aria-label={t('bgSection')}>
          {BACKGROUNDS.map((k) => (
            <label key={k} class={'bg-opt' + (s.background === k ? ' on' : '')}>
              <input
                type="radio"
                name="bg"
                checked={s.background === k}
                onChange={() => (k === 'image' && !wallpaper.value ? fileRef.current?.click() : set('background', k))}
                onClick={() => k === 'image' && !wallpaper.value && fileRef.current?.click()}
              />
              <span class="bg-thumb">{thumb(k)}</span>
              <span class="bg-name">{t(`bg_${k}`)}</span>
            </label>
          ))}
          {personalBgs.value.map((b) => (
            <label key={'p-' + b.id} class={'bg-opt' + (isPersonal && s.bgPersonal === b.id ? ' on' : '')}>
              <input
                type="radio"
                name="bg"
                checked={isPersonal && s.bgPersonal === b.id}
                onChange={() => {
                  set('bgPersonal', b.id);
                  set('background', 'personal');
                }}
              />
              <span class="bg-thumb">
                <span class="thumb-img thumb-pixel" style={{ backgroundImage: `url("${b.url}")` }} />
              </span>
              <span class="bg-name">{b.name}</span>
            </label>
          ))}
        </div>
        {personalBgs.value.length > 0 && <p class="muted small">{t('bgPersonalNote')}</p>}
      </section>

      {isPersonal && (
        <section class="panel-section">
          <div class="field toggles">
            <Toggle checked={s.bgAnimate} onChange={(v) => set('bgAnimate', v)} label={t('bgAnimate')} />
            <Toggle checked={s.bgTilt} onChange={(v) => set('bgTilt', v)} label={t('bgTilt')} />
          </div>
          <Range
            id="bg-speed"
            label={t('bgSpeed')}
            value={s.bgSpeed}
            min={0.25}
            max={2}
            step={0.25}
            unit="×"
            onInput={(v) => set('bgSpeed', v)}
          />
        </section>
      )}

      {isScene && (
        <section class="panel-section">
          <h3>{t('bgColors')}</h3>
          <div class="palette-row" role="radiogroup" aria-label={t('bgColors')}>
            {BG_PALETTES.map((p) => (
              <label key={p} class={'palette-opt' + (s.bgPalette === p ? ' on' : '')} title={t(`pal_${p}`)}>
                <input type="radio" name="pal" checked={s.bgPalette === p} onChange={() => set('bgPalette', p)} />
                <span class="palette-dots" style={{ background: PALETTES[p].ground }}>
                  {PALETTES[p].colors.slice(0, 3).map((c) => (
                    <i key={c} style={{ background: c }} />
                  ))}
                </span>
                <span>{t(`pal_${p}`)}</span>
              </label>
            ))}
          </div>
          <div class="field toggles">
            <Toggle checked={s.bgAnimate} onChange={(v) => set('bgAnimate', v)} label={t('bgAnimate')} />
          </div>
          <Range
            id="bg-speed"
            label={t('bgSpeed')}
            value={s.bgSpeed}
            min={0.25}
            max={2}
            step={0.25}
            unit="×"
            onInput={(v) => set('bgSpeed', v)}
          />
          <p class="muted small">{t('bgBattery')}</p>
          {s.background === 'rain' && (
            <label class="field" for="bg-sign">
              <span class="field-label">{t('bgSign')}</span>
              <input
                id="bg-sign"
                class="input"
                maxLength={24}
                placeholder="PUB"
                value={s.bgSign}
                onInput={(e) => set('bgSign', e.currentTarget.value)}
              />
              <span class="muted small">{t('bgSignNote')}</span>
            </label>
          )}
        </section>
      )}

      {s.background === 'image' && (
        <section class="panel-section">
          <h3>{t('wallpaper')}</h3>
          {wallpaper.value && <div class="wallpaper-preview" style={{ backgroundImage: `url("${wallpaper.value}")` }} />}
          <div class="row-btns">
            <button class="btn btn-small" disabled={busy} onClick={() => fileRef.current?.click()}>
              {busy ? t('loading') : t('wallpaperChange')}
            </button>
            {wallpaper.value && (
              <button
                class="btn btn-small btn-danger-ghost"
                onClick={async () => {
                  await saveWallpaper(null);
                  wallpaper.value = null;
                  set('background', 'none');
                }}
              >
                {t('wallpaperRemove')}
              </button>
            )}
          </div>
          <Range id="bg-blur" label={t('bgBlur')} value={s.bgBlur} min={0} max={20} unit="px" onInput={(v) => set('bgBlur', v)} />
          <Range id="bg-pixel" label={t('bgPixel')} value={s.bgPixel} min={0} max={16} unit="px" onInput={(v) => set('bgPixel', v)} />
          <div class="field toggles">
            <Toggle checked={s.bgTilt} onChange={(v) => set('bgTilt', v)} label={t('bgTilt')} />
          </div>
          <p class="muted small">{t('bgFxNote')}</p>
          <p class="muted small">{t('wallpaperNote')}</p>
        </section>
      )}

      {s.background !== 'none' && (
        <section class="panel-section">
          <Range id="bg-dim" label={t('bgDim')} value={s.bgDim} min={0} max={80} unit="%" onInput={(v) => set('bgDim', v)} />
        </section>
      )}

      <input
        ref={fileRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
        hidden
        onChange={(e) => {
          const f = e.currentTarget.files?.[0];
          e.currentTarget.value = '';
          if (f) void upload(f);
        }}
      />
    </>
  );
}

// ---------- pestaña ----------

function TabTab({ s }: { s: Settings }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const title = s.tabTitle || t('newTabTitle');
  return (
    <section class="panel-section">
      <h3>{t('tabSection')}</h3>
      <div class="tab-preview" aria-hidden="true">
        <span class="tab-chip">
          <img src={tabIconHref(s.tabIcon)} width={16} height={16} alt="" />
          <span>{title}</span>
          <i>✕</i>
        </span>
      </div>
      <div class="field">
        <span class="field-label">{t('tabIcon')}</span>
        <div class="row-btns">
          <button class={'btn btn-small' + (s.tabIcon.kind === 'default' ? ' on' : '')} onClick={() => set('tabIcon', { kind: 'default' })}>
            <img src="/icons/16.png" width={16} height={16} alt="" /> {t('tabIconDefault')}
          </button>
          <button
            class={'btn btn-small' + (s.tabIcon.kind === 'emoji' ? ' on' : '')}
            onClick={async (e) => {
              const v = await pickEmoji(e.currentTarget, false).catch(() => null);
              if (v) set('tabIcon', { kind: 'emoji', value: v });
            }}
          >
            {s.tabIcon.kind === 'emoji' ? s.tabIcon.value : '😀'} {t('iconEmoji')}
          </button>
          <button class={'btn btn-small' + (s.tabIcon.kind === 'image' ? ' on' : '')} onClick={() => fileRef.current?.click()}>
            🖼 {t('tabIconImage')}
          </button>
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml,image/x-icon"
          hidden
          onChange={async (e) => {
            const f = e.currentTarget.files?.[0];
            e.currentTarget.value = '';
            if (!f) return;
            try {
              set('tabIcon', { kind: 'image', dataUrl: await fileToTabIcon(f) });
            } catch (err) {
              imageError(err);
            }
          }}
        />
      </div>
      <label class="field" for="tab-title">
        <span class="field-label">{t('tabTitle')}</span>
        <input
          id="tab-title"
          class="input"
          maxLength={60}
          placeholder={t('newTabTitle')}
          value={s.tabTitle}
          onInput={(e) => set('tabTitle', e.currentTarget.value)}
        />
      </label>
      <p class="muted small">{t('tabNote')}</p>
    </section>
  );
}

// ---------- datos y más ----------

function DataTab({ close }: { close: () => void }) {
  const fileRef = useRef<HTMLInputElement>(null);
  return (
    <section class="panel-section">
      <h3>{t('data')}</h3>
      <div class="btn-col">
        <button
          class="btn"
          onClick={() => {
            close();
            importOpen.value = true;
          }}
        >
          {t('importBookmarks')}
        </button>
        <button class="btn" onClick={exportData}>
          {t('exportJson')}
        </button>
        <button class="btn" onClick={() => fileRef.current?.click()}>
          {t('importJson')}
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={(e) => {
            const f = e.currentTarget.files?.[0];
            e.currentTarget.value = '';
            if (f) void importData(f);
          }}
        />
      </div>
      <p class="muted small">{t('dataNote')}</p>
    </section>
  );
}

function MoreTab() {
  const [meta, setMeta] = useState<Meta | null>(null);
  useEffect(() => {
    loadMeta()
      .then(setMeta)
      .catch(() => {});
  }, []);
  const showRate = meta && !meta.ratePromptDismissed && Date.now() - meta.installedAt > RATE_AFTER_DAYS * 86400000;
  const version = chrome.runtime.getManifest?.().version ?? '';
  const sc: [string[], string][] = [
    [['Ctrl', 'K'], t('scSearch')],
    [['Alt', '1…5'], t('scSheets')],
    [['Ctrl', 'Z'], t('scUndo')],
    [['E'], t('scEdit')],
    [['Ctrl', 'V'], t('scPaste')],
    [['F2'], t('scRename')],
    [['/'], t('scSearch')],
  ];
  return (
    <>
      <section class="panel-section">
        <h3>{t('shortcuts')}</h3>
        <dl class="shortcuts">
          {sc.map(([keys, label], n) => (
            <Fragment key={n}>
              <dt>
                {keys.map((k, i) => (
                  <Fragment key={k}>
                    {i > 0 && '+'}
                    <kbd>{k}</kbd>
                  </Fragment>
                ))}
              </dt>
              <dd>{label}</dd>
            </Fragment>
          ))}
        </dl>
      </section>
      <section class="panel-section">
        <h3>{t('about')}</h3>
        <p class="muted small">{t('aboutText', version)}</p>
        <div class="btn-col">
          {showRate && (
            <div class="rate-box">
              <a class="btn btn-primary" href={storeReviewUrl()} target="_blank" rel="noopener">
                {t('rate')}
              </a>
              <button
                class="btn btn-small"
                onClick={() => {
                  if (!meta) return;
                  const next = { ...meta, ratePromptDismissed: true };
                  setMeta(next);
                  void saveMeta(next);
                }}
              >
                {t('notNow')}
              </button>
            </div>
          )}
          <a class="btn" href="welcome.html">
            {t('openWelcome')}
          </a>
          {DONATE_URL && (
            <a class="btn" href={DONATE_URL} target="_blank" rel="noopener">
              {t('donate')}
            </a>
          )}
          {REPO_URL && (
            <a class="btn" href={REPO_URL} target="_blank" rel="noopener">
              {t('sourceCode')}
            </a>
          )}
          {PRIVACY_URL && (
            <a class="btn" href={PRIVACY_URL} target="_blank" rel="noopener">
              {t('privacy')}
            </a>
          )}
        </div>
      </section>
    </>
  );
}

// ---------- panel ----------

export function SettingsPanel() {
  const open = settingsOpen.value;
  const s = data.value?.settings;
  const panel = useRef<HTMLElement>(null);
  const [tab, setTab] = useState<Tab>('look');

  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    panel.current?.querySelector<HTMLElement>('[role=tab][aria-selected=true]')?.focus();
    return () => prev?.focus?.();
  }, [open]);

  if (!open || !s) return null;
  const close = () => (settingsOpen.value = false);

  return (
    <aside
      ref={panel}
      class="settings-panel"
      role="dialog"
      aria-label={t('settings')}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.stopPropagation();
          close();
        }
      }}
    >
      <header class="panel-head">
        <h2>{t('settings')}</h2>
        <button class="icon-btn" aria-label={t('close')} title={t('close')} onClick={close}>
          ✕
        </button>
      </header>
      <div
        class="panel-tabs"
        role="tablist"
        aria-label={t('settings')}
        onKeyDown={(e) => {
          if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
          const i = TABS.indexOf(tab);
          const next = TABS[(i + (e.key === 'ArrowRight' ? 1 : -1) + TABS.length) % TABS.length];
          setTab(next);
          requestAnimationFrame(() => panel.current?.querySelector<HTMLElement>(`#ptab-${next}`)?.focus());
        }}
      >
        {TABS.map((k) => (
          <button
            key={k}
            id={`ptab-${k}`}
            role="tab"
            aria-selected={tab === k}
            aria-controls="panel-body"
            tabIndex={tab === k ? 0 : -1}
            class={'panel-tab' + (tab === k ? ' on' : '')}
            onClick={() => setTab(k)}
          >
            {t(`ptab_${k}`)}
          </button>
        ))}
      </div>
      <div id="panel-body" class="panel-body" role="tabpanel" aria-labelledby={`ptab-${tab}`}>
        {tab === 'look' && <LookTab s={s} />}
        {tab === 'bg' && <BgTab s={s} />}
        {tab === 'tab' && <TabTab s={s} />}
        {tab === 'data' && <DataTab close={close} />}
        {tab === 'more' && <MoreTab />}
      </div>
    </aside>
  );
}
