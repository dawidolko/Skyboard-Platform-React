/*
 * Site footer: back-to-top and install buttons, the support block (GitHub Sponsors and Buy
 * Coffee), page, project and source links, language switch, author and the data and licence
 * notes. The install button stays hidden until public/pwa.js marks the page installable in
 * <html data-pwa>.
 */
import { t, type MessageKey } from '../lib/i18n';
import { Link, useLocationKey, useRoute } from '../lib/router';
import { buildPath, FOOTER_PAGES, NAV_PAGES, type PageId } from '../lib/routes';
import { AUTHOR_URL, GITHUB_REPO_URL, PATRONITE_URL, RELATED_AIRWISE_URL } from '../lib/support';
import { Icon } from './Icons';
import { SupportIcon } from './SupportIcon';
import { SupportLinks } from './SupportLinks';

const LABELS: Partial<Record<PageId, MessageKey>> = {
  board: 'nav.board',
  airports: 'nav.airports',
  weather: 'nav.weather',
  map: 'nav.map',
  sources: 'nav.sources',
  support: 'nav.support',
  accessibility: 'nav.accessibility',
};

export function Footer() {
  const route = useRoute();
  const { locale } = route;
  const search = useLocationKey().split('?')[1];
  const other = locale === 'pl' ? 'en' : 'pl';
  const top = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    document.getElementById('main')?.focus({ preventScroll: true });
  };
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-top">
          <div>
            <p className="footer-brand">{t(locale, 'app.name')}</p>
            <p className="muted footer-text">{t(locale, 'footer.about')}</p>
          </div>
          <div className="footer-actions">
            <button type="button" className="btn btn-ghost" onClick={top}>
              <Icon name="arrow-up" />
              {t(locale, 'footer.backToTop')}
            </button>
            <button type="button" className="btn btn-ghost footer-install" data-pwa-install>
              <SupportIcon name="download" />
              {t(locale, 'footer.install')}
            </button>
          </div>
        </div>

        <SupportLinks />

        <div className="footer-grid">
          <nav aria-label={t(locale, 'footer.pages')}>
            <h2 className="footer-heading">{t(locale, 'footer.pages')}</h2>
            <ul>
              {[...NAV_PAGES, ...FOOTER_PAGES].map((page) => (
                <li key={page}>
                  <Link href={buildPath(locale, page)}>
                    {t(locale, LABELS[page] ?? 'nav.home')}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <nav aria-label={t(locale, 'footer.project')}>
            <h2 className="footer-heading">{t(locale, 'footer.project')}</h2>
            <ul>
              {PATRONITE_URL ? (
                <li>
                  <a href={PATRONITE_URL} rel="noopener noreferrer" target="_blank">
                    {t(locale, 'support.patronite')}
                  </a>
                </li>
              ) : null}
              <li>
                <a href={GITHUB_REPO_URL} rel="noopener noreferrer" target="_blank">
                  {t(locale, 'footer.sourceCode')}
                </a>
              </li>
            </ul>
          </nav>
          <nav aria-label={t(locale, 'footer.more')}>
            <h2 className="footer-heading">{t(locale, 'footer.more')}</h2>
            <ul>
              <li>
                <a href={RELATED_AIRWISE_URL} rel="noopener noreferrer" target="_blank">
                  {t(locale, 'footer.airwise')}
                </a>
              </li>
              <li>
                <a href={AUTHOR_URL} rel="noopener noreferrer" target="_blank">
                  {t(locale, 'footer.author')}
                </a>
              </li>
              <li>
                <a
                  href={`${buildPath(other, route.page, route.icao)}${search ? `?${search}` : ''}`}
                  hrefLang={other}
                  lang={other}
                >
                  {t(locale, 'nav.langSwitch')}
                </a>
              </li>
            </ul>
          </nav>
        </div>

        <p className="footer-legal muted">{t(locale, 'footer.license')}</p>
      </div>
    </footer>
  );
}
