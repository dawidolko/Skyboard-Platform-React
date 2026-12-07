/*
 * Support page: GitHub Sponsors, Buy Coffee and (when configured) Patronite, what the support
 * pays for, and the statement that support never unlocks features or sells OpenSky data.
 */
import { Icon } from '../components/Icons';
import { SupportIcon } from '../components/SupportIcon';
import { PageLayout, Section, type SectionDef } from '../components/PageLayout';
import { t } from '../lib/i18n';
import { useLocale } from '../lib/router';
import {
  BUYCOFFEE_URL,
  GITHUB_REPO_URL,
  GITHUB_SPONSORS_URL,
  PATRONITE_URL,
  RELATED_AIRWISE_URL,
} from '../lib/support';

const SECTIONS: SectionDef[] = [
  { id: 'why', label: 'support.why' },
  { id: 'ways', label: 'support.ways' },
  { id: 'terms', label: 'support.terms' },
];

export function SupportPage() {
  const locale = useLocale();
  return (
    <PageLayout
      title={t(locale, 'support.title')}
      lead={t(locale, 'support.lead')}
      sections={SECTIONS}
      next={['sources', 'accessibility', 'airports']}
      photo="closing-wing"
    >
      <Section id="why" title={t(locale, 'support.why')}>
        <ul className="plain-list">
          <li>{t(locale, 'support.why1')}</li>
          <li>{t(locale, 'support.why2')}</li>
          <li>{t(locale, 'support.why3')}</li>
        </ul>
      </Section>

      <Section id="ways" title={t(locale, 'support.ways')}>
        <div className="support-cards">
          <div className="card">
            <h3>GitHub Sponsors</h3>
            <p className="muted">{t(locale, 'support.sponsorsText')}</p>
            <a className="btn" href={GITHUB_SPONSORS_URL} rel="noopener noreferrer" target="_blank">
              <Icon name="heart" />
              {t(locale, 'support.githubSponsors')}
            </a>
          </div>
          <div className="card">
            <h3>Buy Coffee</h3>
            <p className="muted">{t(locale, 'support.coffeeText')}</p>
            <a className="btn" href={BUYCOFFEE_URL} rel="noopener noreferrer" target="_blank">
              <SupportIcon name="cup" />
              {t(locale, 'support.buyCoffee')}
            </a>
          </div>
          {PATRONITE_URL ? (
            <div className="card">
              <h3>Patronite</h3>
              <p className="muted">{t(locale, 'support.patroniteText')}</p>
              <a className="btn" href={PATRONITE_URL} rel="noopener noreferrer" target="_blank">
                {t(locale, 'support.patronite')}
              </a>
            </div>
          ) : null}
          <div className="card">
            <h3>{t(locale, 'support.freeWays')}</h3>
            <p className="muted">{t(locale, 'support.freeText')}</p>
            <a
              className="btn btn-ghost"
              href={GITHUB_REPO_URL}
              rel="noopener noreferrer"
              target="_blank"
            >
              {t(locale, 'footer.sourceCode')}
            </a>{' '}
            <a
              className="btn btn-ghost"
              href={RELATED_AIRWISE_URL}
              rel="noopener noreferrer"
              target="_blank"
            >
              {t(locale, 'footer.airwise')}
            </a>
          </div>
        </div>
      </Section>

      <Section id="terms" title={t(locale, 'support.terms')}>
        <div className="notice" role="note">
          <p>{t(locale, 'sources.openskyTerms')}</p>
          <p>{t(locale, 'sources.openskySupport')}</p>
        </div>
      </Section>
    </PageLayout>
  );
}
