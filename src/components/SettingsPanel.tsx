import { useEffect, useRef, useState } from 'preact/hooks';
import { DONATE_URL, PRIVACY_URL, RATE_AFTER_DAYS, REPO_URL, storeReviewUrl } from '../config';
import { t } from '../i18n';
import { backupFileName, exportJson, loadMeta, saveMeta, type Meta } from '../storage';
import { data, replaceAll, setSetting } from '../store';
import { DENSITIES, FONTS, MAX_FONT_SIZE, MIN_FONT_SIZE, SHAPES, THEMES, type FontName, type Settings } from '../types';
import { importOpen, settingsOpen, showToast } from '../ui';
import { parseAppData } from '../validate';
import { undoToast } from './undoToast';
import { FONT_FAMILIES } from '../theme';

const FONT_LABELS: Record<FontName, string> = {
  inter: 'Inter',
  roboto: 'Roboto',
  poppins: 'Poppins',
  jetbrains: 'JetBrains Mono',
  merriweather: 'Merriweather',
};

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

function Seg<T extends string>({
  value,
  options,
  label,
  onChange,
  name,
}: {
  value: T;
  options: readonly T[];
  label: (v: T) => string;
  onChange: (v: T) => void;
  name: string;
}) {
  return (
    <div class="seg" role="radiogroup">
      {options.map((o) => (
        <label key={o} class={'seg-opt' + (o === value ? ' on' : '')}>
          <input type="radio" name={name} checked={o === value} onChange={() => onChange(o)} />
          {label(o)}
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

export function SettingsPanel() {
  const open = settingsOpen.value;
  const s = data.value?.settings;
  const panel = useRef<HTMLElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [meta, setMeta] = useState<Meta | null>(null);

  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    panel.current?.querySelector<HTMLElement>('button, input')?.focus();
    loadMeta()
      .then(setMeta)
      .catch(() => {});
    return () => prev?.focus?.();
  }, [open]);

  if (!open || !s) return null;
  const set = <K extends keyof Settings>(k: K, v: Settings[K]) => setSetting(k, v);
  const close = () => (settingsOpen.value = false);
  const showRate = meta && !meta.ratePromptDismissed && Date.now() - meta.installedAt > RATE_AFTER_DAYS * 86400000;
  const version = chrome.runtime.getManifest?.().version ?? '';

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

      <div class="panel-body">
        <section class="panel-section">
          <h3>{t('appearance')}</h3>
          <div class="field">
            <span class="field-label">{t('theme')}</span>
            <div class="theme-cards" role="radiogroup" aria-label={t('theme')}>
              {THEMES.map((th) => (
                <label key={th} class={'theme-card' + (s.theme === th ? ' on' : '')} data-preview={th}>
                  <input type="radio" name="theme" checked={s.theme === th} onChange={() => set('theme', th)} />
                  <span class="theme-swatch" aria-hidden="true">
                    <i />
                    <i />
                    <i />
                  </span>
                  {t(`theme_${th}`)}
                </label>
              ))}
            </div>
          </div>

          <div class="field">
            <span class="field-label">{t('font')}</span>
            <div class="font-list" role="radiogroup" aria-label={t('font')}>
              {FONTS.map((f) => (
                <label key={f} class={'font-opt' + (s.font === f ? ' on' : '')} style={{ fontFamily: FONT_FAMILIES[f] }}>
                  <input type="radio" name="font" checked={s.font === f} onChange={() => set('font', f)} />
                  <span class="font-name">{FONT_LABELS[f]}</span>
                  <span class="font-sample">{t(`font_${f}`)} · Aa Bb 123</span>
                </label>
              ))}
            </div>
          </div>

          <label class="field">
            <span class="field-label">
              {t('fontSize')} <output>{s.fontSize}px</output>
            </span>
            <input
              type="range"
              min={MIN_FONT_SIZE}
              max={MAX_FONT_SIZE}
              step={1}
              value={s.fontSize}
              onInput={(e) => set('fontSize', Number(e.currentTarget.value))}
            />
          </label>
        </section>

        <section class="panel-section">
          <h3>{t('layout')}</h3>
          <div class="field">
            <span class="field-label">{t('density')}</span>
            <Seg
              name="density"
              value={s.density}
              options={DENSITIES}
              label={(v) => t(`density_${v}`)}
              onChange={(v) => set('density', v)}
            />
          </div>
          <div class="field">
            <span class="field-label">{t('cellShape')}</span>
            <Seg name="shape" value={s.cellShape} options={SHAPES} label={(v) => t(`shape_${v}`)} onChange={(v) => set('cellShape', v)} />
          </div>
          <div class="field toggles">
            <Toggle checked={s.showIcons} onChange={(v) => set('showIcons', v)} label={t('showIcons')} />
            <Toggle checked={s.showTitles} onChange={(v) => set('showTitles', v)} label={t('showTitles')} />
            <Toggle checked={s.showDomain} onChange={(v) => set('showDomain', v)} label={t('showDomain')} />
            <Toggle checked={s.openInNewTab} onChange={(v) => set('openInNewTab', v)} label={t('openInNewTabSetting')} />
          </div>
        </section>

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
              ⭐ {t('importBookmarks')}
            </button>
            <button class="btn" onClick={exportData}>
              ⬇️ {t('exportJson')}
            </button>
            <button class="btn" onClick={() => fileRef.current?.click()}>
              ⬆️ {t('importJson')}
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

        <section class="panel-section">
          <h3>{t('shortcuts')}</h3>
          <dl class="shortcuts">
            <dt>
              <kbd>Ctrl</kbd>+<kbd>K</kbd>
            </dt>
            <dd>{t('scSearch')}</dd>
            <dt>
              <kbd>Alt</kbd>+<kbd>1</kbd>…<kbd>5</kbd>
            </dt>
            <dd>{t('scSheets')}</dd>
            <dt>
              <kbd>Ctrl</kbd>+<kbd>Z</kbd>
            </dt>
            <dd>{t('scUndo')}</dd>
            <dt>
              <kbd>E</kbd>
            </dt>
            <dd>{t('scEdit')}</dd>
            <dt>
              <kbd>Ctrl</kbd>+<kbd>V</kbd>
            </dt>
            <dd>{t('scPaste')}</dd>
            <dt>
              <kbd>F2</kbd>
            </dt>
            <dd>{t('scRename')}</dd>
          </dl>
        </section>

        <section class="panel-section">
          <h3>{t('about')}</h3>
          <p class="muted small">{t('aboutText', version)}</p>
          <div class="btn-col">
            {showRate && (
              <div class="rate-box">
                <a class="btn btn-primary" href={storeReviewUrl()} target="_blank" rel="noopener">
                  ⭐ {t('rate')}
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
            {DONATE_URL && (
              <a class="btn" href={DONATE_URL} target="_blank" rel="noopener">
                ☕ {t('donate')}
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
      </div>
    </aside>
  );
}
