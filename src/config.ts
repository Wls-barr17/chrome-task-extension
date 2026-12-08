/**
 * Enlaces del proyecto. Déjalos vacíos para ocultar el botón correspondiente.
 * Rellénalos antes de publicar.
 */
export const REPO_URL = '';
export const DONATE_URL = '';
export const PRIVACY_URL = '';

/** Días de uso antes de mostrar el botón "Calificar". */
export const RATE_AFTER_DAYS = 7;

export function storeReviewUrl(): string {
  const id = typeof chrome !== 'undefined' ? chrome.runtime?.id : '';
  const isEdge = typeof navigator !== 'undefined' && /\bEdg\//.test(navigator.userAgent);
  return isEdge ? `https://microsoftedge.microsoft.com/addons/detail/${id}` : `https://chromewebstore.google.com/detail/${id}/reviews`;
}
