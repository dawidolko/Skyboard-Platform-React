/*
 * The support entry of the header: a heart pill in the header tools, before the language link
 * and the theme toggle, that opens a small panel with GitHub Sponsors and Buy Coffee (Base UI
 * popover). A mouse opens it after a short hover, a click, a tap or the keyboard open it too;
 * Escape or a click elsewhere close it and return the focus. Below 1200 px the pill shows only
 * the heart, with the label kept for screen readers and in the title. Below 900 px the
 * navigation folds into the drawer and MenuSupport ends the drawer with the same two options as
 * full-width buttons.
 */
import { Popover } from '@base-ui/react/popover';
import { t, type Locale, type MessageKey } from '../lib/i18n';
import { useLocale } from '../lib/router';
import { BUYCOFFEE_URL, GITHUB_SPONSORS_URL } from '../lib/support';
import { SupportIcon, type SupportIconName } from './SupportIcon';

const OPTIONS: {
  key: string;
  href: string;
  icon: SupportIconName;
  name: string;
  note: MessageKey;
}[] = [
  {
    key: 'sponsors',
    href: GITHUB_SPONSORS_URL,
    icon: 'github',
    name: 'GitHub Sponsors',
    note: 'support.sponsorsNote',
  },
  {
    key: 'coffee',
    href: BUYCOFFEE_URL,
    icon: 'cup',
    name: 'Buy Coffee',
    note: 'support.coffeeNote',
  },
];

function SupportOptions({ locale }: { locale: Locale }) {
  return (
    <>
      <p className="support-panel-pitch">{t(locale, 'support.navPitch')}</p>
      {OPTIONS.map((option) => (
        <a
          key={option.key}
          className="support-option"
          href={option.href}
          target="_blank"
          rel="noopener noreferrer"
        >
          <SupportIcon name={option.icon} size={22} />
          <span className="support-option-text">
            <strong>{option.name}</strong>
            <small>{t(locale, option.note)}</small>
          </span>
          <span className="sr-only"> {t(locale, 'support.newTab')}</span>
        </a>
      ))}
    </>
  );
}

export function NavSupport() {
  const locale = useLocale();
  return (
    <div className="nav-support">
      <Popover.Root>
        <Popover.Trigger
          className="tool-btn support-pill"
          title={t(locale, 'support.navTitle')}
          openOnHover
          delay={150}
          closeDelay={250}
        >
          <span className="support-heart">
            <SupportIcon name="heart" size={16} />
          </span>
          <span className="support-pill-label">{t(locale, 'support.navLabel')}</span>
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Positioner
            className="popup-layer"
            align="end"
            sideOffset={8}
            collisionPadding={12}
          >
            <Popover.Popup
              className="popup support-panel"
              aria-label={t(locale, 'support.navTitle')}
            >
              <SupportOptions locale={locale} />
            </Popover.Popup>
          </Popover.Positioner>
        </Popover.Portal>
      </Popover.Root>
    </div>
  );
}

export function MenuSupport() {
  const locale = useLocale();
  return (
    <div className="menu-support" role="group" aria-labelledby="menu-support-title">
      <p className="menu-support-title" id="menu-support-title">
        <span className="support-heart">
          <SupportIcon name="heart" size={16} />
        </span>
        {t(locale, 'support.navLabel')}
      </p>
      <SupportOptions locale={locale} />
    </div>
  );
}
