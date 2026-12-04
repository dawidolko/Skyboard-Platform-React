/*
 * Inner-page frame: breadcrumb, page header with purpose and data stamp (as a framed photo
 * with live figures when the page passes a photo), a sticky strip of section signs with scroll-spy
 * (a collapsible bar on phones), the page body at full width and a
 * "next steps" strip of related pages.
 */
import { useEffect, useState, type ReactNode } from 'react';
import { Photo } from './Photo';
import { useScrollSpy } from '../hooks/scrollspy';
import { t, type MessageKey } from '../lib/i18n';
import { Link, useLocale } from '../lib/router';
import { buildPath, type PageId } from '../lib/routes';

export interface SectionDef {
  id: string;
  label: MessageKey;
}

interface PageLayoutProps {
  title: string;
  lead: string;
  sections: SectionDef[];
  next: PageId[];
  stamp?: ReactNode;
  breadcrumb?: Array<{ label: string; href: string }>;
  photo?: string;
  figures?: HeadFigure[];
  children: ReactNode;
}

export interface HeadFigure {
  value: ReactNode;
  label: string;
}

const NEXT_LABEL: Record<PageId, MessageKey> = {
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

const NEXT_TEXT: Record<PageId, MessageKey> = {
  home: 'nav.home',
  board: 'next.board',
  airports: 'next.airports',
  airport: 'next.airports',
  weather: 'next.weather',
  map: 'next.map',
  sources: 'next.sources',
  support: 'next.support',
  accessibility: 'next.accessibility',
};

export function PageLayout({
  title,
  lead,
  sections,
  next,
  stamp,
  breadcrumb,
  photo,
  figures,
  children,
}: PageLayoutProps) {
  const locale = useLocale();
  const ids = sections.map((section) => section.id);
  const active = useScrollSpy(ids);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const hash = window.location.hash.slice(1);
    if (hash) document.getElementById(hash)?.scrollIntoView();
  }, []);

  const current = sections.find((section) => section.id === active) ?? sections[0];

  return (
    <div className="container page">
      <nav aria-label={t(locale, 'nav.breadcrumb')} className="breadcrumb">
        <ol>
          <li>
            <Link href={buildPath(locale, 'home')}>{t(locale, 'nav.home')}</Link>
          </li>
          {(breadcrumb ?? []).map((crumb) => (
            <li key={crumb.href}>
              <Link href={crumb.href}>{crumb.label}</Link>
            </li>
          ))}
          <li aria-current="page">{title}</li>
        </ol>
      </nav>
      <header className={photo ? 'page-head page-head-photo on-dark' : 'page-head'}>
        {photo ? (
          <div className="page-head-media" aria-hidden="true">
            <Photo name={photo} priority sizes="(min-width: 76rem) 74rem, 100vw" />
          </div>
        ) : null}
        <div className="page-head-body">
          <h1>{title}</h1>
          <p className="lead">{lead}</p>
          {figures?.length ? (
            <dl className="head-figures">
              {figures.map((figure) => (
                <div key={figure.label}>
                  <dt>{figure.label}</dt>
                  <dd>{figure.value}</dd>
                </div>
              ))}
            </dl>
          ) : null}
          {stamp}
        </div>
      </header>

      <div className="page-grid">
        <aside className="page-nav" aria-label={t(locale, 'page.onThisPage')}>
          <button
            type="button"
            className="page-nav-toggle"
            aria-expanded={open}
            aria-controls="page-nav-list"
            onClick={() => setOpen((value) => !value)}
          >
            <span>{t(locale, 'page.onThisPage')}</span>
            <span className="page-nav-current">{current ? t(locale, current.label) : ''}</span>
          </button>
          <ul id="page-nav-list" className={open ? 'open' : undefined}>
            {sections.map((section) => (
              <li key={section.id}>
                <a
                  href={`#${section.id}`}
                  aria-current={section.id === active ? 'location' : undefined}
                  onClick={() => setOpen(false)}
                >
                  {t(locale, section.label)}
                </a>
              </li>
            ))}
          </ul>
        </aside>
        <div className="page-body">{children}</div>
      </div>

      <section className="next-steps" aria-labelledby="next-steps-title">
        <h2 id="next-steps-title">{t(locale, 'next.title')}</h2>
        <ul>
          {next.map((page) => (
            <li key={page}>
              <Link href={buildPath(locale, page)} className="next-card">
                <span className="next-card-title">{t(locale, NEXT_LABEL[page])}</span>
                <span className="next-card-text">{t(locale, NEXT_TEXT[page])}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

interface SectionProps {
  id: string;
  title: string;
  lead?: string;
  children: ReactNode;
}

export function Section({ id, title, lead, children }: SectionProps) {
  return (
    <section id={id} className="section" aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`}>{title}</h2>
      {lead ? <p className="muted section-lead">{lead}</p> : null}
      {children}
    </section>
  );
}
