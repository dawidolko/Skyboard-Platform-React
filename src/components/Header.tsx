/*
 * Site header: brand, primary navigation, the airport search dialog, the support pill, the
 * language link, the theme toggle and the phone menu. The menu is a drawer (Base UI) that
 * slides in from the right: focus stays inside, Escape, a swipe or a tap beside it close it,
 * and the focus returns to the menu button. It ends with the support section.
 */
import { Drawer } from '@base-ui/react/drawer';
import { useEffect, useState } from 'react';
import { t, type MessageKey } from '../lib/i18n';
import { Link, useLocationKey, useRoute } from '../lib/router';
import { buildPath, NAV_PAGES, type PageId } from '../lib/routes';
import { Icon } from './Icons';
import { MenuSupport, NavSupport } from './NavSupport';
import { SearchDialog } from './SearchDialog';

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
}

export function Header({ theme, onTheme }: HeaderProps) {
  const route = useRoute();
  const { locale } = route;
  const key = useLocationKey();
  const [pathname, search] = key.split('?');
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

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
          <SearchDialog />
          <NavSupport />
          <a
            className="tool-btn lang-link"
            href={switchHref}
            hrefLang={other}
            lang={other}
            aria-label={`${t(locale, 'nav.langSwitch')} (${other.toUpperCase()})`}
          >
            <span className="lang-full">{t(locale, 'nav.langSwitch')}</span>
            <span className="lang-short">{other.toUpperCase()}</span>
          </a>
          <button
            type="button"
            className="tool-btn icon-btn"
            aria-label={t(locale, theme === 'dark' ? 'nav.themeToLight' : 'nav.themeToDark')}
            onClick={onTheme}
          >
            <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
          </button>
          <Drawer.Root open={open} onOpenChange={setOpen} swipeDirection="right">
            <Drawer.Trigger
              className="tool-btn icon-btn menu-btn"
              aria-label={t(locale, 'nav.menuOpen')}
            >
              <Icon name="menu" />
            </Drawer.Trigger>
            <Drawer.Portal>
              <Drawer.Backdrop className="backdrop drawer-backdrop" />
              <Drawer.Viewport className="drawer-viewport">
                <Drawer.Popup id="mobile-nav" className="drawer">
                  <Drawer.Content className="drawer-content">
                    <div className="dialog-head">
                      <Drawer.Title className="dialog-title">{t(locale, 'nav.menu')}</Drawer.Title>
                      <Drawer.Close
                        className="tool-btn icon-btn"
                        aria-label={t(locale, 'nav.menuClose')}
                      >
                        <Icon name="close" />
                      </Drawer.Close>
                    </div>
                    <nav aria-label={t(locale, 'nav.mobileLabel')}>
                      <ul className="drawer-list">{links}</ul>
                    </nav>
                    <MenuSupport />
                  </Drawer.Content>
                </Drawer.Popup>
              </Drawer.Viewport>
            </Drawer.Portal>
          </Drawer.Root>
        </div>
      </div>
    </header>
  );
}
