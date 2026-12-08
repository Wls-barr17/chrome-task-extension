import { useEffect, useState } from 'preact/hooks';
import type { FunctionComponent } from 'preact';
import * as A from '../actions';
import { t } from '../i18n';
import { CHANGED_FOLDERS_KEY, getChangedFolders } from '../storage';
import { data, editMode, firstRun, loadWarning, settings, sheet, undo, update } from '../store';
import {
  changedFolders,
  contextMenu,
  editingCellId,
  emojiState,
  hoveredColumnId,
  importOpen,
  isTyping,
  promptState,
  confirmState,
  searchOpen,
  settingsOpen,
  showToast,
} from '../ui';
import { parseUserUrl } from '../url';
import { CellEditor } from './CellEditor';
import { addUrlToColumn } from './Column';
import { Grid } from './Grid';
import { ImportModal } from './ImportModal';
import { ConfirmDialog, ContextMenu, EmojiPopover, PromptDialog, Toasts } from './Overlays';
import { QuickSearch } from './QuickSearch';
import { SheetTabs } from './SheetTabs';
import { Background } from './Background';
import { Clock } from './Clock';

const anyOverlay = () =>
  !!(
    contextMenu.value ||
    confirmState.value ||
    promptState.value ||
    emojiState.value ||
    editingCellId.value ||
    importOpen.value ||
    searchOpen.value
  );

function onKeyDown(e: KeyboardEvent) {
  const mod = e.ctrlKey || e.metaKey;
  if (mod && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    searchOpen.value = !searchOpen.value;
    return;
  }
  if (anyOverlay()) return;
  if (mod && !e.shiftKey && e.key.toLowerCase() === 'z' && !isTyping()) {
    e.preventDefault();
    if (undo()) showToast(t('undone'));
    return;
  }
  if (e.altKey && !mod && /^[1-5]$/.test(e.key)) {
    const d = data.value;
    const target = d?.sheets[Number(e.key) - 1];
    if (target) {
      e.preventDefault();
      update((x) => A.setActiveSheet(x, target.id));
    }
    return;
  }
  if (isTyping() || mod || e.altKey) return;
  if (e.key === 'e' || e.key === 'E') {
    editMode.value = !editMode.value;
  } else if (e.key === 'Escape') {
    if (settingsOpen.value) settingsOpen.value = false;
    else if (editMode.value) editMode.value = false;
  } else if (e.key === '/') {
    e.preventDefault();
    searchOpen.value = true;
  }
}

/** Pegar una URL con el mouse sobre una columna crea la celda. */
function onPaste(e: ClipboardEvent) {
  if (isTyping() || anyOverlay()) return;
  const colId = hoveredColumnId.value;
  const text = e.clipboardData?.getData('text/plain') ?? '';
  const url = parseUserUrl(text);
  if (!url) return;
  e.preventDefault();
  const d = data.value;
  const target = colId ?? (d ? A.activeSheet(d).columns[0]?.id : undefined);
  if (!target) {
    showToast(t('pasteNoColumn'), { kind: 'error' });
    return;
  }
  void addUrlToColumn(target, url);
}

/** El panel de ajustes se carga la primera vez que se abre. */
function LazySettings() {
  const [Panel, setPanel] = useState<FunctionComponent | null>(null);
  const open = settingsOpen.value;
  useEffect(() => {
    if (open && !Panel) void import('./SettingsPanel').then((m) => setPanel(() => m.SettingsPanel));
  }, [open]);
  return Panel ? <Panel /> : null;
}

export function App() {
  const s = sheet.value;
  const edit = editMode.value;
  const st = settings.value;
  const hasBg = !!st && st.background !== 'none';

  useEffect(() => {
    addEventListener('keydown', onKeyDown);
    addEventListener('paste', onPaste);
    getChangedFolders().then((f) => (changedFolders.value = new Set(f)));
    const onStorage = (changes: Record<string, chrome.storage.StorageChange>, area: string) => {
      if (area === 'local' && changes[CHANGED_FOLDERS_KEY]) {
        const v = changes[CHANGED_FOLDERS_KEY].newValue;
        changedFolders.value = new Set(Array.isArray(v) ? v : []);
      }
    };
    chrome.storage.onChanged.addListener(onStorage);

    const w = loadWarning.value;
    if (w?.kind === 'corrupt') showToast(t('warnCorrupt', w.backupKey), { kind: 'error', ms: 15000 });
    if (w?.kind === 'migrated') showToast(t('warnMigrated', w.from));
    if (new URLSearchParams(location.search).has('import')) {
      importOpen.value = true;
      history.replaceState(null, '', location.pathname);
    }
    return () => {
      removeEventListener('keydown', onKeyDown);
      removeEventListener('paste', onPaste);
      chrome.storage.onChanged.removeListener(onStorage);
    };
  }, []);

  if (!s) return null;

  return (
    <div class={'app' + (edit ? ' editing' : '') + (hasBg ? ' has-bg' : '')}>
      <Background />
      <header class="topbar">
        <SheetTabs />
        <div class="topbar-actions">
          <button
            class="btn btn-ghost search-btn"
            onClick={() => (searchOpen.value = true)}
            title={t('search')}
            aria-keyshortcuts="Control+K"
          >
            🔍 <span class="hide-narrow">{t('search')}</span> <kbd>Ctrl K</kbd>
          </button>
          <button
            class={'btn btn-ghost' + (edit ? ' on' : '')}
            aria-pressed={edit}
            onClick={() => (editMode.value = !edit)}
            title={t('editModeHint')}
            aria-keyshortcuts="E"
          >
            ✏️ <span class="hide-narrow">{edit ? t('done') : t('editMode')}</span>
          </button>
          <button
            class="btn btn-ghost"
            onClick={() => (settingsOpen.value = !settingsOpen.value)}
            aria-expanded={settingsOpen.value}
            title={t('settings')}
          >
            ⚙️ <span class="hide-narrow">{t('settings')}</span>
          </button>
        </div>
      </header>

      {firstRun.value && (
        <div class="banner" role="note">
          <span>👋 {t('welcomeBanner')}</span>
          <button class="btn btn-primary btn-small" onClick={() => ((importOpen.value = true), (firstRun.value = false))}>
            ⭐ {t('importMyBookmarks')}
          </button>
          <button class="icon-btn" aria-label={t('close')} onClick={() => (firstRun.value = false)}>
            ✕
          </button>
        </div>
      )}

      {edit && (
        <div class="edit-hint" role="status">
          {t('editModeOn')}
        </div>
      )}

      {st?.showClock && <Clock />}

      <main id="main" role="tabpanel" aria-label={s.name}>
        <Grid sheet={s} />
      </main>

      <LazySettings />
      <ImportModal />
      <QuickSearch />
      <CellEditor />
      <PromptDialog />
      <ConfirmDialog />
      <EmojiPopover />
      <ContextMenu />
      <Toasts />
    </div>
  );
}
