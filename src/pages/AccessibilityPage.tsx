/*
 * Accessibility statement: the target (WCAG 2.2 AA), what is built in, how it is tested, known
 * limits and how to report a problem. The reader panel is described as a convenience only.
 */
import { PageLayout, Section, type SectionDef } from '../components/PageLayout';
import { t } from '../lib/i18n';
import { useLocale } from '../lib/router';
import { GITHUB_REPO_URL } from '../lib/support';

const SECTIONS: SectionDef[] = [
  { id: 'target', label: 'a11y.target' },
  { id: 'features', label: 'a11y.features' },
  { id: 'testing', label: 'a11y.testing' },
  { id: 'limits', label: 'a11y.limits' },
  { id: 'report', label: 'a11y.report' },
];

export function AccessibilityPage() {
  const locale = useLocale();
  return (
    <PageLayout
      title={t(locale, 'a11y.title')}
      lead={t(locale, 'a11y.lead')}
      sections={SECTIONS}
      next={['sources', 'support', 'airports']}
    >
      <Section id="target" title={t(locale, 'a11y.target')}>
        <p>{t(locale, 'a11y.targetText')}</p>
      </Section>
      <Section id="features" title={t(locale, 'a11y.features')}>
        <ul className="plain-list">
          {(['a11y.f1', 'a11y.f2', 'a11y.f3', 'a11y.f4', 'a11y.f5', 'a11y.f6'] as const).map(
            (key) => (
              <li key={key}>{t(locale, key)}</li>
            ),
          )}
        </ul>
      </Section>
      <Section id="testing" title={t(locale, 'a11y.testing')}>
        <p>{t(locale, 'a11y.testingText')}</p>
      </Section>
      <Section id="limits" title={t(locale, 'a11y.limits')}>
        <p>{t(locale, 'a11y.limitsText')}</p>
      </Section>
      <Section id="report" title={t(locale, 'a11y.report')}>
        <p>
          {t(locale, 'a11y.reportText')}{' '}
          <a href={`${GITHUB_REPO_URL}/issues`} rel="noopener noreferrer" target="_blank">
            {t(locale, 'a11y.reportLink')}
          </a>
        </p>
      </Section>
    </PageLayout>
  );
}
