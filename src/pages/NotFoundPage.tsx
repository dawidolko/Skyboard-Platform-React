/*
 * 404 page: a short explanation and links to the main pages.
 */
import { t } from '../lib/i18n';
import { Link, useLocale } from '../lib/router';
import { buildPath } from '../lib/routes';

export function NotFoundPage() {
  const locale = useLocale();
  return (
    <div className="container page notfound">
      <p className="eyebrow">404</p>
      <h1>{t(locale, 'notfound.title')}</h1>
      <p className="lead">{t(locale, 'notfound.text')}</p>
      <p className="notfound-links">
        <Link className="btn" href={buildPath(locale, 'home')}>
          {t(locale, 'nav.home')}
        </Link>
        <Link className="btn btn-ghost" href={buildPath(locale, 'airports')}>
          {t(locale, 'nav.airports')}
        </Link>
        <Link className="btn btn-ghost" href={buildPath(locale, 'weather')}>
          {t(locale, 'nav.weather')}
        </Link>
      </p>
    </div>
  );
}
