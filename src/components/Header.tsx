/*
 * Site header: brand, primary navigation, the support pill, language link, theme toggle and the
 * mobile drawer (focus trap, Escape and route change close it, focus returns to the menu
 * button), which ends with the support section.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusTrap } from '../hooks/focus';
import { t, type MessageKey } from '../lib/i18n';
import { Link, useLocationKey, useRoute } from '../lib/router';
import { buildPath, NAV_PAGES, type PageId } from '../lib/routes';
import { Icon } from './Icons';
import { MenuSupport, NavSupport } from './NavSupport';

const LABELS: Record<PageId, MessageKey> = {
  home: 'nav.home',
  board: 'nav.board',
  airports: 'nav.airports',
  airport: 'nav.airports',
  weather: 'nav.weather',
  map: 'nav.map',
  sources: 'nav.sources',
  support: 'nav.support',
  accessibility: 'nav.accessibility',
};

interface HeaderProps {
  theme: 'dark' | 'light';
  onTheme: () => void;
  onMenu: (open: boolean) => void;
}

export function Header({ theme, onTheme, onMenu }: HeaderProps) {
  const route = useRoute();
  const { locale } = route;
  const key = useLocationKey();
  const [pathname, search] = key.split('?');
  const [open, setOpen] = useState(false);
  const drawer = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const close = useCallback(() => setOpen(false), []);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    onMenu(open);
  }, [open, onMenu]);

  useFocusTrap(open, drawer, close, toggle);

  const other = locale === 'pl' ? 'en' : 'pl';
  const switchHref = `${buildPath(other, route.page, route.icao)}${search ? `?${search}` : ''}`;
  const pages: PageId[] = [...NAV_PAGES, 'support'];
  const links = pages.map((page) => (
    <li key={page}>
      <Link
        href={buildPath(locale, page)}
        aria-current={
          route.page === page || (page === 'airports' && route.page === 'airport')
            ? 'page'
            : undefined
        }
      >
        {t(locale, LABELS[page])}
      </Link>
    </li>
  ));

  return (
    <header className="site-header">
      <div className="container header-inner">
        <Link className="brand" href={buildPath(locale, 'home')}>
          <img src="/favicon.svg" alt="" width={32} height={32} />
          <span>{t(locale, 'app.name')}</span>
        </Link>

        <nav className="desktop-nav" aria-label={t(locale, 'nav.primaryLabel')}>
          <ul className="nav-list">{links}</ul>
        </nav>

        <div className="header-tools">
          <NavSupport />
          <a className="tool-btn lang-link" href={switchHref} hrefLang={other} lang={other}>
            {t(locale, 'nav.langSwitch')}
          </a>
          <button
            type="button"
            className="tool-btn icon-btn"
            aria-label={t(locale, theme === 'dark' ? 'nav.themeToLight' : 'nav.themeToDark')}
            onClick={onTheme}
          >
            <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
          </button>
          <button
            ref={toggle}
            type="button"
            className="tool-btn icon-btn menu-btn"
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={t(locale, open ? 'nav.menuClose' : 'nav.menuOpen')}
            onClick={() => setOpen((value) => !value)}
          >
            <Icon name={open ? 'close' : 'menu'} />
          </button>
        </div>
      </div>

      <div
        id="mobile-nav"
        ref={drawer}
        className="drawer"
        role="dialog"
        aria-modal="true"
        aria-label={t(locale, 'nav.primaryLabel')}
        hidden={!open}
      >
        <nav aria-label={t(locale, 'nav.mobileLabel')}>
          <ul className="drawer-list">{links}</ul>
        </nav>
        <MenuSupport />
      </div>
    </header>
  );
}
