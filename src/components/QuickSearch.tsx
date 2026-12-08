import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { t } from '../i18n';
import { data, update } from '../store';
import * as A from '../actions';
import { searchOpen } from '../ui';
import { hostnameOf } from '../url';
import { CellIcon } from './CellIcon';
import type { AppData, Cell } from '../types';

export interface SearchHit {
  cell: Cell;
  sheetId: string;
  sheetName: string;
  columnTitle: string;
  score: number;
}

const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** Busca en todas las celdas de todas las hojas. Todas las palabras deben aparecer. */
export function searchCells(d: AppData, query: string, limit = 50): SearchHit[] {
  const words = fold(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const hits: SearchHit[] = [];
  for (const sheet of d.sheets) {
    for (const col of sheet.columns) {
      for (const cell of col.cells) {
        const title = fold(cell.title);
        const url = fold(cell.url);
        const ctx = fold(col.title);
        let score = 0;
        let all = true;
        for (const w of words) {
          if (title.startsWith(w)) score += 4;
          else if (title.includes(w)) score += 3;
          else if (hostnameOf(url).includes(w)) score += 2;
          else if (url.includes(w) || ctx.includes(w)) score += 1;
          else {
            all = false;
            break;
          }
        }
        if (all) hits.push({ cell, sheetId: sheet.id, sheetName: sheet.name, columnTitle: col.title, score });
      }
    }
  }
  return hits.sort((a, b) => b.score - a.score || a.cell.title.localeCompare(b.cell.title)).slice(0, limit);
}

export function QuickSearch() {
  // Se monta de cero en cada apertura: empieza vacío sin borrar lo que se escriba rápido.
  return searchOpen.value ? <SearchDialog /> : null;
}

function SearchDialog() {
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const d = data.value;
  const hits = useMemo(() => (d ? searchCells(d, q) : []), [d, q]);

  useLayoutEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    inputRef.current?.focus();
    return () => prev?.focus?.();
  }, []);
  useEffect(() => setSel(0), [q]);
  useEffect(() => {
    listRef.current?.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest' });
  }, [sel]);

  const close = () => (searchOpen.value = false);

  const go = (hit: SearchHit, newTab: boolean) => {
    close();
    if (newTab) chrome.tabs.create({ url: hit.cell.url, active: false });
    else if (d?.settings.openInNewTab) chrome.tabs.create({ url: hit.cell.url });
    else chrome.tabs.update({ url: hit.cell.url });
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      close();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSel((s) => Math.min(s + 1, hits.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSel((s) => Math.max(s - 1, 0));
    } else if (e.key === 'Enter' && hits[sel]) {
      e.preventDefault();
      if (e.altKey) {
        // Alt+Enter: ir a la hoja donde está el enlace.
        update((x) => A.setActiveSheet(x, hits[sel].sheetId));
        close();
      } else go(hits[sel], e.ctrlKey || e.metaKey);
    }
  };

  return (
    <div class="backdrop backdrop-top" onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div class="search-box" role="dialog" aria-modal="true" aria-label={t('search')}>
        <input
          ref={inputRef}
          class="search-input"
          type="search"
          placeholder={t('searchPlaceholder')}
          value={q}
          role="combobox"
          aria-expanded={hits.length > 0}
          aria-controls="search-results"
          aria-activedescendant={hits[sel] ? `hit-${hits[sel].cell.id}` : undefined}
          onInput={(e) => setQ(e.currentTarget.value)}
          onKeyDown={onKeyDown}
        />
        {q && (
          <ul ref={listRef} id="search-results" class="search-results" role="listbox">
            {hits.length === 0 && <li class="search-empty">{t('noResults')}</li>}
            {hits.map((h, i) => (
              <li
                key={h.cell.id}
                id={`hit-${h.cell.id}`}
                role="option"
                aria-selected={i === sel}
                class={'search-hit' + (i === sel ? ' sel' : '')}
                onMouseMove={() => setSel(i)}
                onClick={(e) => go(h, e.ctrlKey || e.metaKey)}
                onAuxClick={(e) => e.button === 1 && go(h, true)}
              >
                <CellIcon cell={h.cell} />
                <span class="hit-text">
                  <span class="hit-title">{h.cell.title}</span>
                  <span class="hit-meta">
                    {h.sheetName} › {h.columnTitle} · {hostnameOf(h.cell.url)}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        )}
        <div class="search-help">{t('searchHelp')}</div>
      </div>
    </div>
  );
}
