/*
 * Reads a raw METAR report into plain sentences in the visitor's language: wind, visibility,
 * present weather, cloud layers, temperature and dew point, pressure and the trend. Groups it
 * does not know are left out; the raw report stays on the page next to the reading.
 */
import { t, type Locale, type MessageKey } from './i18n';

export interface MetarLine {
  label: string;
  text: string;
}

const INTENSITY: Record<string, MessageKey> = {
  '-': 'metar.wx.light',
  '+': 'metar.wx.heavy',
  VC: 'metar.wx.vicinity',
};
const CODES = [
  'MI',
  'BC',
  'PR',
  'DR',
  'BL',
  'SH',
  'TS',
  'FZ',
  'DZ',
  'RA',
  'SN',
  'SG',
  'IC',
  'PL',
  'GR',
  'GS',
  'UP',
  'BR',
  'FG',
  'FU',
  'VA',
  'DU',
  'SA',
  'HZ',
  'PY',
  'PO',
  'SQ',
  'FC',
  'SS',
  'DS',
];
const FEMININE = new Set(['DZ', 'GS', 'FG']);
const GENDERED = new Set(['FZ', 'SH']);
const WEATHER = new RegExp(`^(-|\\+|VC)?((?:${CODES.join('|')})+)$`);
const COVER: Record<string, MessageKey> = {
  FEW: 'metar.cloud.FEW',
  SCT: 'metar.cloud.SCT',
  BKN: 'metar.cloud.BKN',
  OVC: 'metar.cloud.OVC',
};

function temp(raw: string): number {
  return raw.startsWith('M') ? -Number(raw.slice(1)) : Number(raw);
}

function number(value: number, locale: Locale, digits = 0): string {
  return new Intl.NumberFormat(locale === 'pl' ? 'pl-PL' : 'en-GB', {
    maximumFractionDigits: digits,
  }).format(value);
}

export function readMetar(raw: string, locale: Locale): MetarLine[] {
  const groups = raw.trim().split(/\s+/);
  const lines: MetarLine[] = [];
  const weather: string[] = [];
  const clouds: string[] = [];
  const trend: string[] = [];
  const add = (label: MessageKey, text: string) => lines.push({ label: t(locale, label), text });
  for (const group of groups) {
    let match: RegExpMatchArray | null;
    if ((match = group.match(/^(\d{3}|VRB)(\d{2,3})(?:G(\d{2,3}))?(KT|MPS)$/))) {
      const [, dir, speed, gust, unit] = match;
      const value = `${Number(speed)} ${unit === 'KT' ? 'kt' : 'm/s'}`;
      if (Number(speed) === 0) add('metar.wind', t(locale, 'metar.calm'));
      else {
        const from =
          dir === 'VRB'
            ? t(locale, 'metar.variable')
            : t(locale, 'metar.from', { dir: Number(dir) });
        const gusts = gust
          ? t(locale, 'metar.gusts', { gust: `${Number(gust)} ${unit === 'KT' ? 'kt' : 'm/s'}` })
          : '';
        add('metar.wind', `${from}, ${value}${gusts}`);
      }
    } else if ((match = group.match(/^(\d{3})V(\d{3})$/))) {
      add(
        'metar.windVar',
        t(locale, 'metar.between', { a: Number(match[1]), b: Number(match[2]) }),
      );
    } else if (group === 'CAVOK') {
      add('metar.visibility', t(locale, 'metar.cavok'));
    } else if (
      /^\d{4}$/.test(group) &&
      !lines.some((l) => l.label === t(locale, 'metar.visibility'))
    ) {
      const metres = Number(group);
      add(
        'metar.visibility',
        metres >= 9999 ? t(locale, 'metar.vis10') : `${number(metres / 1000, locale, 1)} km`,
      );
    } else if ((match = group.match(/^(P)?(\d+)(?:\/(\d+))?SM$/))) {
      const miles = match[3] ? Number(match[2]) / Number(match[3]) : Number(match[2]);
      add(
        'metar.visibility',
        `${match[1] ? t(locale, 'metar.over') : ''}${number(miles * 1.609, locale, 1)} km`,
      );
    } else if ((match = group.match(WEATHER))) {
      const parts = match[2].match(/.{2}/g) ?? [];
      const feminine = FEMININE.has(parts[parts.length - 1] ?? '');
      const word = (code: string) =>
        t(locale, `metar.wx.${code}${feminine && GENDERED.has(code) ? 'f' : ''}` as MessageKey);
      const words =
        parts[0] === 'TS' && parts.length > 1
          ? [word('TS'), t(locale, 'metar.wx.with'), ...parts.slice(1).map(word)]
          : parts.map(word);
      const intensity = match[1]
        ? `${t(locale, `${INTENSITY[match[1]]}${feminine && match[1] !== 'VC' ? 'f' : ''}` as MessageKey)} `
        : '';
      weather.push(intensity + words.join(' '));
    } else if ((match = group.match(/^(FEW|SCT|BKN|OVC)(\d{3})(CB|TCU)?$/))) {
      const feet = Number(match[2]) * 100;
      const kind = match[3] ? ` (${t(locale, match[3] === 'CB' ? 'metar.cb' : 'metar.tcu')})` : '';
      clouds.push(
        `${t(locale, COVER[match[1]])} ${t(locale, 'metar.at', { ft: number(feet, locale), m: number(Math.round((feet * 0.3048) / 10) * 10, locale) })}${kind}`,
      );
    } else if ((match = group.match(/^VV(\d{3})$/))) {
      clouds.push(t(locale, 'metar.vv', { ft: number(Number(match[1]) * 100, locale) }));
    } else if (['NSC', 'NCD', 'SKC', 'CLR'].includes(group)) {
      clouds.push(t(locale, 'metar.noClouds'));
    } else if ((match = group.match(/^(M?\d{2})\/(M?\d{2})$/))) {
      add('metar.temps', t(locale, 'metar.tempDew', { temp: temp(match[1]), dew: temp(match[2]) }));
    } else if ((match = group.match(/^Q(\d{4})$/))) {
      add('metar.pressure', `${Number(match[1])} hPa`);
    } else if ((match = group.match(/^A(\d{4})$/))) {
      const inches = Number(match[1]) / 100;
      add(
        'metar.pressure',
        `${number(inches * 33.8639, locale)} hPa (${number(inches, locale, 2)} inHg)`,
      );
    } else if (group === 'NOSIG') {
      trend.push(t(locale, 'metar.nosig'));
    } else if (group === 'BECMG' || group === 'TEMPO') {
      trend.push(t(locale, group === 'BECMG' ? 'metar.becmg' : 'metar.tempo'));
      break;
    } else if (group === 'RMK') {
      break;
    }
  }
  if (weather.length) add('metar.weather', weather.join(', '));
  if (clouds.length) add('metar.clouds', clouds.join('; '));
  if (trend.length) add('metar.trend', trend.join(', '));
  const order: MessageKey[] = [
    'metar.wind',
    'metar.windVar',
    'metar.visibility',
    'metar.weather',
    'metar.clouds',
    'metar.temps',
    'metar.pressure',
    'metar.trend',
  ];
  const rank = (label: string) => order.findIndex((key) => t(locale, key) === label);
  return lines.sort((a, b) => rank(a.label) - rank(b.label));
}
