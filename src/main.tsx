import { render } from 'preact';
import './styles/fonts.css';
import './styles/themes.css';
import './styles/base.css';
import { App } from './components/App';
import { lang, t } from './i18n';
import { init } from './store';
import { bindAppearance } from './theme';

document.documentElement.lang = lang;
document.title = t('newTabTitle');

init()
  .then(() => {
    bindAppearance();
    render(<App />, document.getElementById('app')!);
    performance.mark('migrid:rendered');
  })
  .catch((e) => {
    console.error(e);
    const el = document.getElementById('app')!;
    el.textContent = `${t('loadError')} ${String(e?.message ?? e)}`;
    el.className = 'fatal';
  });
