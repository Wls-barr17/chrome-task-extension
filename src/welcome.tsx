import { render } from 'preact';
import './styles/fonts.css';
import './styles/themes.css';
import './styles/welcome.css';
import { lang, t } from './i18n';

const dark = matchMedia('(prefers-color-scheme: dark)').matches;
document.documentElement.dataset.theme = dark ? 'dark' : 'light';
document.documentElement.lang = lang;
document.title = t('welcomeTitle');

function Welcome() {
  return (
    <main class="welcome">
      <img src="/icons/128.png" width={72} height={72} alt="" />
      <h1>{t('welcomeTitle')}</h1>
      <p class="lead">{t('welcomeLead')}</p>

      <section class="welcome-card warn">
        <h2>⚠️ {t('welcomeKeepTitle')}</h2>
        <p>{t('welcomeKeepText')}</p>
        <ol>
          <li>{t('welcomeKeep1')}</li>
          <li>{t('welcomeKeep2')}</li>
        </ol>
      </section>

      <section class="welcome-card">
        <h2>🚀 {t('welcomeStartTitle')}</h2>
        <ol>
          <li>{t('welcomeStep1')}</li>
          <li>{t('welcomeStep2')}</li>
          <li>{t('welcomeStep3')}</li>
        </ol>
        <div class="welcome-actions">
          <a class="btn btn-primary" href="newtab.html?import=1">
            ⭐ {t('importMyBookmarks')}
          </a>
          <a class="btn" href="newtab.html">
            {t('welcomeOpenBoard')}
          </a>
        </div>
      </section>

      <section class="welcome-card">
        <h2>🔒 {t('welcomePrivacyTitle')}</h2>
        <p>{t('welcomePrivacyText')}</p>
      </section>
    </main>
  );
}

render(<Welcome />, document.getElementById('welcome')!);
