/*
 * The TAF forecast of one airport: the raw text from aviationweather.gov and its reading as a
 * timeline of periods (the main forecast and each change group with its time in UTC), with
 * the source and the time of issue.
 */
import { useTaf } from '../lib/data';
import { intlLocale, t } from '../lib/i18n';
import { useLocale } from '../lib/router';
import { readTaf } from '../lib/taf';

export function TafForecast({ icao }: { icao: string }) {
  const locale = useLocale();
  const taf = useTaf();
  if (taf.isLoading) return <p role="status">{t(locale, 'common.loading')}</p>;
  const entry = taf.data?.tafs[icao];
  if (!entry) return <p className="muted">{t(locale, 'taf.none')}</p>;
  const periods = readTaf(entry.raw, entry.issueTime, locale);
  const issued = entry.issueTime
    ? new Intl.DateTimeFormat(intlLocale(locale), {
        day: 'numeric',
        month: 'long',
        hour: '2-digit',
        minute: '2-digit',
        timeZone: 'UTC',
      }).format(new Date(entry.issueTime))
    : '—';
  return (
    <div className="taf">
      <p className="raw-metar" aria-label={t(locale, 'taf.raw')}>
        {entry.raw}
      </p>
      <p className="muted">{t(locale, 'taf.issued', { time: issued })}</p>
      <ol className="taf-periods">
        {periods.map((period, index) => (
          <li key={`${period.kind}-${index}`} className={index === 0 ? 'taf-base' : undefined}>
            <p className="taf-kind">
              <strong>{period.kind}</strong>
              {period.when ? <span>{period.when}</span> : null}
            </p>
            <dl>
              {period.lines.map((line) => (
                <div key={line.label}>
                  <dt>{line.label}</dt>
                  <dd>{line.text}</dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ol>
      <p className="muted">{t(locale, 'taf.note')}</p>
    </div>
  );
}
