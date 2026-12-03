/*
 * Reads a raw TAF forecast into periods in the visitor's language: the main forecast and each
 * change group (BECMG, TEMPO, FM, PROB30 and PROB40) with its validity in UTC, and the wind,
 * visibility, weather and clouds of each period read by the METAR reader. Groups it does not
 * know are left out; the raw forecast stays on the page next to the reading.
 */
import { intlLocale, t, type Locale, type MessageKey } from './i18n';
import { readMetar, type MetarLine } from './metar';

export interface TafPeriod {
  kind: string;
  when: string;
  lines: MetarLine[];
}

const KINDS: Record<string, MessageKey> = {
  BASE: 'taf.base',
  BECMG: 'taf.becmg',
  TEMPO: 'taf.tempo',
  FM: 'taf.fm',
  PROB30: 'taf.prob30',
  PROB40: 'taf.prob40',
  'PROB30 TEMPO': 'taf.prob30tempo',
  'PROB40 TEMPO': 'taf.prob40tempo',
};

function dateAt(issued: Date, day: number, hour: number, minute = 0): Date {
  const date = new Date(
    Date.UTC(issued.getUTCFullYear(), issued.getUTCMonth(), day, hour % 24, minute),
  );
  if (hour === 24) date.setUTCDate(date.getUTCDate() + 1);
  if (day < issued.getUTCDate() - 15) date.setUTCMonth(date.getUTCMonth() + 1);
  return date;
}

function stamp(date: Date, locale: Locale): string {
  return new Intl.DateTimeFormat(intlLocale(locale), {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'UTC',
  }).format(date);
}

function range(group: string, issued: Date, locale: Locale): string | null {
  const match = group.match(/^(\d{2})(\d{2})\/(\d{2})(\d{2})$/);
  if (!match) return null;
  const from = dateAt(issued, Number(match[1]), Number(match[2]));
  const to = dateAt(issued, Number(match[3]), Number(match[4]));
  return t(locale, 'taf.range', { from: stamp(from, locale), to: stamp(to, locale) });
}

export function readTaf(raw: string, issueTime: string | null, locale: Locale): TafPeriod[] {
  const issued = issueTime ? new Date(issueTime) : new Date();
  const groups = raw.trim().split(/\s+/);
  const periods: Array<{ kind: string; when: string; tokens: string[] }> = [];
  let current = { kind: 'BASE', when: '', tokens: [] as string[] };
  for (let i = 0; i < groups.length; i += 1) {
    const group = groups[i];
    if (group === 'RMK') break;
    const fm = group.match(/^FM(\d{2})(\d{2})(\d{2})$/);
    const prob = /^PROB(30|40)$/.test(group);
    if (group === 'BECMG' || group === 'TEMPO' || prob || fm) {
      periods.push(current);
      let kind = fm ? 'FM' : group;
      if (prob && groups[i + 1] === 'TEMPO') {
        kind = `${group} TEMPO`;
        i += 1;
      }
      let when = '';
      if (fm) {
        when = t(locale, 'taf.from', {
          time: stamp(dateAt(issued, Number(fm[1]), Number(fm[2]), Number(fm[3])), locale),
        });
      } else if (groups[i + 1] && range(groups[i + 1], issued, locale)) {
        when = range(groups[i + 1], issued, locale) ?? '';
        i += 1;
      }
      current = { kind, when, tokens: [] };
      continue;
    }
    if (current.kind === 'BASE' && !current.when) {
      const valid = range(group, issued, locale);
      if (valid) {
        current.when = valid;
        continue;
      }
    }
    current.tokens.push(group);
  }
  periods.push(current);
  return periods
    .map((period) => ({
      kind: t(locale, KINDS[period.kind] ?? 'taf.base'),
      when: period.when,
      lines: readMetar(period.tokens.join(' '), locale).filter(
        (line) => line.label !== t(locale, 'metar.trend'),
      ),
    }))
    .filter((period) => period.lines.length > 0);
}
