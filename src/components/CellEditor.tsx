import { useEffect, useState } from 'preact/hooks';
import * as A from '../actions';
import { t } from '../i18n';
import { data, update } from '../store';
import { ACCENT_COLORS, type IconSpec } from '../types';
import { editingCellId, faviconNonce, pickEmoji } from '../ui';
import { colorFromString, hostnameOf, parseUserUrl } from '../url';
import { CellIcon } from './CellIcon';
import { Modal } from './Modal';
import { undoToast } from './undoToast';

const BG_COLORS = ['', '#FDECEC', '#FDF3E1', '#FFF9DB', '#E8F6EC', '#E6F1FB', '#EEEBFC', '#F5E8F3', '#ECEDEF'];

export function CellEditor() {
  const id = editingCellId.value;
  const found = id && data.value ? A.findCell(data.value, id) : undefined;
  const cell = found?.cell;

  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [icon, setIcon] = useState<IconSpec>({ kind: 'favicon' });
  const [bg, setBg] = useState('');

  useEffect(() => {
    if (!cell) return;
    setTitle(cell.title);
    setUrl(cell.url);
    setIcon(cell.icon);
    setBg(cell.bg ?? '');
  }, [id]);

  if (!id || !cell) return null;

  const close = () => (editingCellId.value = null);
  const parsedUrl = parseUserUrl(url);
  const letterColor = icon.kind === 'letter' ? icon.color : colorFromString(hostnameOf(parsedUrl ?? cell.url));

  const save = (e?: Event) => {
    e?.preventDefault();
    if (!parsedUrl) return;
    update((d) => A.updateCell(d, cell.id, { title, url: parsedUrl, icon, bg }), { undo: t('undoEditCell') });
    close();
  };

  const remove = () => {
    update((d) => A.deleteCell(d, cell.id), { undo: t('undoDeleteCell', cell.title) });
    undoToast(t('cellDeleted', cell.title));
    close();
  };

  const preview = { ...cell, title, url: parsedUrl ?? cell.url, icon, bg };

  return (
    <Modal
      title={t('editLink')}
      onClose={close}
      labelId="cell-editor-title"
      footer={
        <>
          <button class="btn btn-danger-ghost" onClick={remove}>
            {t('delete')}
          </button>
          <span class="spacer" />
          <button class="btn" onClick={close}>
            {t('cancel')}
          </button>
          <button class="btn btn-primary" type="submit" form="cell-form" disabled={!parsedUrl}>
            {t('save')}
          </button>
        </>
      }
    >
      <form id="cell-form" class="form" onSubmit={save}>
        <div class="cell-preview" style={bg ? { '--cell-bg': bg } : undefined}>
          <CellIcon cell={preview} size={28} />
          <span>{title || hostnameOf(preview.url)}</span>
        </div>
        <label class="field">
          <span>{t('title')}</span>
          <input class="input" value={title} maxLength={120} autofocus onInput={(e) => setTitle(e.currentTarget.value)} />
        </label>
        <label class="field">
          <span>{t('url')}</span>
          <input
            class={'input' + (parsedUrl ? '' : ' invalid')}
            value={url}
            inputMode="url"
            aria-invalid={!parsedUrl}
            onInput={(e) => setUrl(e.currentTarget.value)}
          />
          {!parsedUrl && <small class="field-error">{t('invalidUrl')}</small>}
        </label>

        <fieldset class="field">
          <legend>{t('icon')}</legend>
          <div class="seg" role="radiogroup">
            <label class={'seg-opt' + (icon.kind === 'favicon' ? ' on' : '')}>
              <input type="radio" name="icon" checked={icon.kind === 'favicon'} onChange={() => setIcon({ kind: 'favicon' })} />
              {t('iconFavicon')}
            </label>
            <label class={'seg-opt' + (icon.kind === 'emoji' ? ' on' : '')}>
              <input
                type="radio"
                name="icon"
                checked={icon.kind === 'emoji'}
                onChange={async (e) => {
                  const v = await pickEmoji(e.currentTarget.parentElement as HTMLElement, false);
                  if (v) setIcon({ kind: 'emoji', value: v });
                }}
              />
              {t('iconEmoji')}
            </label>
            <label class={'seg-opt' + (icon.kind === 'letter' ? ' on' : '')}>
              <input
                type="radio"
                name="icon"
                checked={icon.kind === 'letter'}
                onChange={() => setIcon({ kind: 'letter', color: letterColor })}
              />
              {t('iconLetter')}
            </label>
          </div>
          {icon.kind === 'emoji' && (
            <button
              type="button"
              class="btn btn-small"
              onClick={async (e) => {
                const v = await pickEmoji(e.currentTarget, false);
                if (v) setIcon({ kind: 'emoji', value: v });
              }}
            >
              {icon.value} {t('changeEmoji')}
            </button>
          )}
          {icon.kind === 'letter' && (
            <div class="swatches" role="radiogroup" aria-label={t('letterColor')}>
              {[colorFromString(hostnameOf(preview.url)), ...ACCENT_COLORS].map((c, i) => (
                <button
                  type="button"
                  key={c + i}
                  role="radio"
                  aria-checked={icon.color === c}
                  aria-label={t('colorN', i + 1)}
                  class={'swatch' + (icon.color === c ? ' on' : '')}
                  style={{ background: c }}
                  onClick={() => setIcon({ kind: 'letter', color: c })}
                />
              ))}
            </div>
          )}
          {icon.kind === 'favicon' && (
            <button
              type="button"
              class="btn btn-small"
              onClick={() => (faviconNonce.value = { ...faviconNonce.value, [cell.id]: Date.now() })}
            >
              🔄 {t('refreshIcon')}
            </button>
          )}
        </fieldset>

        <fieldset class="field">
          <legend>{t('background')}</legend>
          <div class="swatches" role="radiogroup" aria-label={t('background')}>
            {BG_COLORS.map((c, i) => (
              <button
                type="button"
                key={c || 'none'}
                role="radio"
                aria-checked={bg === c}
                aria-label={c ? t('colorN', i) : t('noColor')}
                class={'swatch' + (bg === c ? ' on' : '') + (c ? '' : ' swatch-none')}
                style={c ? { background: c } : undefined}
                onClick={() => setBg(c)}
              />
            ))}
          </div>
        </fieldset>
      </form>
    </Modal>
  );
}
