import { messages, type MessageKey } from './i18n/messages';

export type Lang = 'es' | 'en';

export function detectLang(): Lang {
  let l = '';
  try {
    l = (typeof chrome !== 'undefined' && chrome.i18n?.getUILanguage?.()) || '';
  } catch {
    /* fuera de la extensión */
  }
  if (!l && typeof navigator !== 'undefined') l = navigator.language;
  return l.toLowerCase().startsWith('es') ? 'es' : 'en';
}

export const lang: Lang = detectLang();

/** Texto traducido. $1, $2… se reemplazan por los argumentos. */
export function t(key: MessageKey, ...subs: (string | number)[]): string {
  const m = messages[key];
  let s = m ? m[lang] : key;
  subs.forEach((v, i) => {
    s = s.split(`$${i + 1}`).join(String(v));
  });
  return s;
}
