/*
 * Data stamp shown on every data view: source name, last update time and a stale label when
 * the snapshot is older than three refresh intervals.
 */
import { formatStamp, isStale } from '../lib/data';
import { intlLocale, t } from '../lib/i18n';
import { sourceName } from '../lib/names';
import { useLocale } from '../lib/router';

interface SourceNoteProps {
  source: string;
  updatedAt: string;
  note?: string;
}

export function SourceNote({ source, updatedAt, note }: SourceNoteProps) {
  const locale = useLocale();
  const stale = isStale(updatedAt);
  return (
    <p className="source-note">
      <span>
        {t(locale, 'source.label')}: {sourceName(source, locale)}
      </span>
      <span>
        {t(locale, 'source.updated', { date: formatStamp(updatedAt, intlLocale(locale)) })} UTC
      </span>
      {stale ? <span className="stale-flag">{t(locale, 'source.stale')}</span> : null}
      {note ? <span>{note}</span> : null}
    </p>
  );
}
