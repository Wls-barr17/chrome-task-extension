import { useEffect, useState } from 'preact/hooks';
import * as A from '../actions';
import { getFolderTree, importFolders, type FolderInfo } from '../bookmarks';
import { t } from '../i18n';
import { data, update } from '../store';
import { MAX_SHEETS } from '../types';
import { importOpen, showToast } from '../ui';
import { Modal } from './Modal';
import { undoToast } from './undoToast';

const NEW_SHEET = '__new__';

export function ImportModal() {
  const open = importOpen.value;
  const d = data.value;
  const [tree, setTree] = useState<FolderInfo[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [flatten, setFlatten] = useState(true);
  const [target, setTarget] = useState<string>('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setChecked(new Set());
    setTarget(d?.settings.activeSheetId ?? '');
    setTree(null);
    setError(null);
    getFolderTree()
      .then((tr) => {
        setTree(tr);
        setExpanded(new Set(tr.map((f) => f.id)));
      })
      .catch((e) => setError(String(e?.message ?? e)));
  }, [open]);

  if (!open || !d) return null;
  const close = () => (importOpen.value = false);
  const canNewSheet = d.sheets.length < MAX_SHEETS;

  const toggle = (id: string) => {
    const next = new Set(checked);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setChecked(next);
  };
  const toggleExpand = (id: string) => {
    const next = new Set(expanded);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setExpanded(next);
  };

  const run = async () => {
    if (checked.size === 0) return;
    setBusy(true);
    try {
      const columns = await importFolders([...checked], flatten);
      const result = update(
        (x) => {
          let sheetId = target;
          if (target === NEW_SHEET) {
            sheetId = A.addSheet(x, t('importedSheetName'), '⭐');
          }
          A.setActiveSheet(x, sheetId);
          return A.addImportedColumns(x, sheetId, columns);
        },
        { undo: t('undoImport') },
      );
      close();
      if (result.columns === 0) showToast(t('importNothing', result.skipped));
      else undoToast(t('importDone', result.columns, result.cells, result.skipped));
    } catch (e) {
      showToast(t('importError', String((e as Error)?.message ?? e)), { kind: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const renderFolder = (f: FolderInfo) => {
    const hasKids = f.children.length > 0;
    const isOpen = expanded.has(f.id);
    return (
      <li key={f.id} role="treeitem" aria-expanded={hasKids ? isOpen : undefined} aria-selected={checked.has(f.id)}>
        <div class="tree-row">
          {hasKids ? (
            <button class="icon-btn tree-toggle" aria-label={isOpen ? t('collapse') : t('expand')} onClick={() => toggleExpand(f.id)}>
              {isOpen ? '▾' : '▸'}
            </button>
          ) : (
            <span class="tree-toggle" />
          )}
          <label class="tree-label">
            <input type="checkbox" checked={checked.has(f.id)} onChange={() => toggle(f.id)} disabled={f.totalLinks === 0} />
            <span class="tree-folder" aria-hidden="true">
              📁
            </span>
            <span class="tree-name">{f.title || t('untitledFolder')}</span>
            <span class="tree-count">{flatten || !hasKids ? f.totalLinks : `${f.directLinks} · ${f.totalLinks}`}</span>
          </label>
        </div>
        {hasKids && isOpen && <ul role="group">{f.children.map(renderFolder)}</ul>}
      </li>
    );
  };

  const selectedLinks = (() => {
    if (!tree) return 0;
    let n = 0;
    const walk = (fs: FolderInfo[]) =>
      fs.forEach((f) => {
        if (checked.has(f.id)) n += f.totalLinks;
        else walk(f.children);
      });
    walk(tree);
    return n;
  })();

  return (
    <Modal
      title={t('importBookmarks')}
      onClose={close}
      wide
      labelId="import-title"
      footer={
        <>
          <span class="foot-note">{checked.size > 0 ? t('importSelected', checked.size, selectedLinks) : t('importHint')}</span>
          <span class="spacer" />
          <button class="btn" onClick={close}>
            {t('cancel')}
          </button>
          <button class="btn btn-primary" disabled={checked.size === 0 || busy || (target === NEW_SHEET && !canNewSheet)} onClick={run}>
            {busy ? t('importing') : t('import')}
          </button>
        </>
      }
    >
      <div class="import-layout">
        <div class="import-tree" aria-busy={!tree && !error}>
          {error && <p class="field-error">{error}</p>}
          {!tree && !error && <p class="muted">{t('loading')}</p>}
          {tree && (
            <ul role="tree" aria-label={t('bookmarkFolders')} aria-multiselectable="true">
              {tree.map(renderFolder)}
            </ul>
          )}
        </div>
        <div class="import-options">
          <fieldset class="field">
            <legend>{t('subfolders')}</legend>
            <label class="radio">
              <input type="radio" name="flatten" checked={flatten} onChange={() => setFlatten(true)} />
              <span>
                <strong>{t('flatten')}</strong>
                <small>{t('flattenHint')}</small>
              </span>
            </label>
            <label class="radio">
              <input type="radio" name="flatten" checked={!flatten} onChange={() => setFlatten(false)} />
              <span>
                <strong>{t('separate')}</strong>
                <small>{t('separateHint')}</small>
              </span>
            </label>
          </fieldset>
          <label class="field">
            <span>{t('destinationSheet')}</span>
            <select class="input" value={target} onChange={(e) => setTarget(e.currentTarget.value)}>
              {d.sheets.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.emoji ? s.emoji + ' ' : ''}
                  {s.name}
                </option>
              ))}
              <option value={NEW_SHEET} disabled={!canNewSheet}>
                {canNewSheet ? t('newSheetOption') : t('newSheetOptionFull', MAX_SHEETS)}
              </option>
            </select>
          </label>
          <p class="muted small">{t('importDedupeNote')}</p>
        </div>
      </div>
    </Modal>
  );
}
