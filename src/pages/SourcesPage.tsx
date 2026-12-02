/*
 * Sources page: every data source with licence, access, refresh and status, the OpenSky
 * non-commercial terms, and the image, geometry and font credits.
 */
import { PageLayout, Section, type SectionDef } from '../components/PageLayout';
import { SourceNote } from '../components/SourceNote';
import credits from '../../public/credits.json';
import { SUMMARY } from '../lib/data';
import { t, type MessageKey } from '../lib/i18n';
import { useLocale } from '../lib/router';
import type { Credit } from '../lib/types';

const SECTIONS: SectionDef[] = [
  { id: 'data', label: 'sources.data' },
  { id: 'opensky', label: 'sources.opensky' },
  { id: 'credits', label: 'sources.credits' },
];

interface SourceRow {
  name: string;
  url: string;
  gives: MessageKey;
  licence: MessageKey;
  status: MessageKey;
}

const ROWS: SourceRow[] = [
  {
    name: 'OurAirports',
    url: 'https://ourairports.com/data/',
    gives: 'sources.ourairportsGives',
    licence: 'sources.publicDomain',
    status: 'status.connected',
  },
  {
    name: 'aviationweather.gov Data API',
    url: 'https://aviationweather.gov/data/api/',
    gives: 'sources.metarGives',
    licence: 'sources.usGov',
    status: 'status.connected',
  },
  {
    name: 'AeroDataBox',
    url: 'https://aerodatabox.com/',
    gives: 'sources.aerodataboxGives',
    licence: 'sources.perTerms',
    status: 'status.notConnected',
  },
  {
    name: 'OpenSky Network',
    url: 'https://opensky-network.org/',
    gives: 'sources.openskyGives',
    licence: 'sources.nonCommercial',
    status: 'status.notConnected',
  },
];

const OTHER: Array<{ name: string; url: string; what: MessageKey; licence: string }> = [
  {
    name: 'Natural Earth',
    url: 'https://www.naturalearthdata.com/',
    what: 'sources.geoWhat',
    licence: 'Public domain',
  },
  {
    name: 'IBM Plex',
    url: 'https://github.com/IBM/plex',
    what: 'sources.fontWhat',
    licence: 'SIL Open Font License 1.1',
  },
];

export function SourcesPage() {
  const locale = useLocale();
  return (
    <PageLayout
      title={t(locale, 'sources.title')}
      lead={t(locale, 'sources.lead')}
      sections={SECTIONS}
      next={['support', 'accessibility', 'airports']}
      stamp={<SourceNote source={SUMMARY.source} updatedAt={SUMMARY.updatedAt} />}
    >
      <Section id="data" title={t(locale, 'sources.data')} lead={t(locale, 'sources.dataLead')}>
        <div
          className="table-scroll"
          tabIndex={0}
          role="region"
          aria-label={t(locale, 'sources.data')}
        >
          <table>
            <caption className="sr-only">{t(locale, 'sources.data')}</caption>
            <thead>
              <tr>
                <th scope="col">{t(locale, 'sources.colSource')}</th>
                <th scope="col">{t(locale, 'sources.colGives')}</th>
                <th scope="col">{t(locale, 'sources.colLicence')}</th>
                <th scope="col">{t(locale, 'sources.colStatus')}</th>
              </tr>
            </thead>
            <tbody>
              {ROWS.map((row) => (
                <tr key={row.name}>
                  <th scope="row">
                    <a href={row.url} rel="noopener noreferrer" target="_blank">
                      {row.name}
                    </a>
                  </th>
                  <td>{t(locale, row.gives)}</td>
                  <td>{t(locale, row.licence)}</td>
                  <td>{t(locale, row.status)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="muted">{t(locale, 'sources.refresh')}</p>
      </Section>

      <Section id="opensky" title={t(locale, 'sources.opensky')}>
        <div className="notice" role="note">
          <p>{t(locale, 'sources.openskyTerms')}</p>
          <p>{t(locale, 'sources.openskySupport')}</p>
          <p>
            <a
              href="https://opensky-network.org/about/terms-of-use"
              rel="noopener noreferrer"
              target="_blank"
            >
              {t(locale, 'sources.openskyLink')}
            </a>
          </p>
        </div>
      </Section>

      <Section
        id="credits"
        title={t(locale, 'sources.credits')}
        lead={t(locale, 'sources.creditsLead')}
      >
        <ul className="credits">
          {(credits as Credit[]).map((credit) => (
            <li key={credit.file}>
              <a href={credit.source} rel="noopener noreferrer" target="_blank">
                {credit.title}
              </a>
              {' — '}
              {credit.author},{' '}
              <a href={credit.licenseUrl} rel="noopener noreferrer" target="_blank">
                {credit.license}
              </a>
            </li>
          ))}
          {OTHER.map((item) => (
            <li key={item.name}>
              <a href={item.url} rel="noopener noreferrer" target="_blank">
                {item.name}
              </a>
              {' — '}
              {t(locale, item.what)}, {item.licence}
            </li>
          ))}
        </ul>
      </Section>
    </PageLayout>
  );
}
