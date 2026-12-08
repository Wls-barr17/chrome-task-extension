import { t } from '../i18n';
import { undo } from '../store';
import { showToast } from '../ui';

/** Aviso con botón "Deshacer" (también funciona Ctrl+Z). */
export function undoToast(message: string) {
  showToast(message, { action: { label: t('undo'), run: () => undo() } });
}
