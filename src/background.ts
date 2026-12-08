/**
 * Service worker. Solo despierta al instalar, al actualizar o cuando cambian los
 * favoritos. No guarda estado en memoria: todo va a chrome.storage.
 */
import { CHANGED_FOLDERS_KEY, META_KEY } from './keys';

chrome.runtime.onInstalled.addListener(async ({ reason }) => {
  if (reason === chrome.runtime.OnInstalledReason.INSTALL) {
    await chrome.storage.local.set({ [META_KEY]: { installedAt: Date.now() } });
    await chrome.tabs.create({ url: chrome.runtime.getURL('welcome.html') });
  }
});

/** Carpeta y todas sus carpetas de arriba (una columna aplanada incluye subcarpetas). */
async function withAncestors(folderId: string | undefined): Promise<string[]> {
  const ids: string[] = [];
  let id = folderId;
  for (let guard = 0; id && guard < 30; guard++) {
    ids.push(id);
    try {
      const [node] = await chrome.bookmarks.get(id);
      id = node?.parentId;
    } catch {
      break;
    }
  }
  return ids;
}

async function markChanged(...folderIds: (string | undefined)[]) {
  const all = new Set<string>();
  for (const f of folderIds) for (const id of await withAncestors(f)) all.add(id);
  if (all.size === 0) return;
  const got = await chrome.storage.local.get(CHANGED_FOLDERS_KEY);
  const prev: string[] = Array.isArray(got[CHANGED_FOLDERS_KEY]) ? got[CHANGED_FOLDERS_KEY] : [];
  const next = [...new Set([...prev, ...all])].slice(-500);
  if (next.length !== prev.length) await chrome.storage.local.set({ [CHANGED_FOLDERS_KEY]: next });
}

async function parentOf(id: string) {
  try {
    const [node] = await chrome.bookmarks.get(id);
    return node?.parentId;
  } catch {
    return undefined;
  }
}

chrome.bookmarks.onCreated.addListener((_id, node) => void markChanged(node.parentId));
chrome.bookmarks.onRemoved.addListener((id, info) => void markChanged(info.parentId, id));
chrome.bookmarks.onChanged.addListener(async (id) => void markChanged(await parentOf(id), id));
chrome.bookmarks.onMoved.addListener((_id, info) => void markChanged(info.parentId, info.oldParentId));
