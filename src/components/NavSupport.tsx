/*
 * The support entry of the header: a heart pill in the header tools, before the language link
 * and the theme toggle, that opens a small panel with GitHub Sponsors and Buy Coffee. A mouse
 * opens it after a short hover and closes it a moment after leaving; keyboard focus and a click
 * or tap open it too. Escape, a click elsewhere or focus leaving the widget close it, and
 * Escape returns focus to the pill. Below 1200 px the pill shows only the heart, with the label
 * kept for screen readers and in the title. Below 900 px the navigation folds into the drawer
 * and MenuSupport ends the drawer with the same two options as full-width buttons.
 */
import { useEffect, useRef, useState } from 'react';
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
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const timer = useRef<number | undefined>(undefined);
  const returning = useRef(false);

  function set(next: boolean) {
    window.clearTimeout(timer.current);
    setOpen(next);
  }

  function later(next: boolean) {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setOpen(next), next ? 150 : 250);
  }

  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key !== 'Escape') return;
      set(false);
      returning.current = true;
      button.current?.focus();
      returning.current = false;
    }
    function onClick(event: MouseEvent) {
      if (event.target instanceof Node && !root.current?.contains(event.target)) set(false);
    }
    document.addEventListener('keydown', onKey);
    document.addEventListener('click', onClick);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('click', onClick);
    };
  }, [open]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  return (
    <div
      ref={root}
      className="nav-support"
      onPointerEnter={(event) => {
        if (event.pointerType === 'mouse') later(true);
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === 'mouse') later(false);
      }}
      onFocus={(event) => {
        const from = event.relatedTarget instanceof Node ? event.relatedTarget : null;
        const pill = button.current;
        if (
          pill &&
          !returning.current &&
          (event.target as Node) === pill &&
          !root.current?.contains(from) &&
          pill.matches(':focus-visible')
        ) {
          set(true);
        }
      }}
      onBlur={(event) => {
        const to = event.relatedTarget instanceof Node ? event.relatedTarget : null;
        if (!root.current?.contains(to)) set(false);
      }}
    >
      <button
        ref={button}
        type="button"
        className="tool-btn support-pill"
        aria-expanded={open}
        aria-controls="nav-support-panel"
        title={t(locale, 'support.navTitle')}
        onClick={() => set(!open)}
      >
        <span className="support-heart">
          <SupportIcon name="heart" size={16} />
        </span>
        <span className="support-pill-label">{t(locale, 'support.navLabel')}</span>
      </button>
      <div id="nav-support-panel" className="support-panel" hidden={!open}>
        <SupportOptions locale={locale} />
      </div>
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
