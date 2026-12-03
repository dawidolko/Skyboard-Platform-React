/*
 * Small formatting helpers: country names from ISO codes, numbers in the visitor's locale,
 * wind and temperature text and the observation time of a METAR in UTC.
 */
import type { Metar } from './types';
import { intlLocale, t, type Locale } from './i18n';

export function countryName(code: string, locale: Locale): string {
  try {
    return new Intl.DisplayNames(intlLocale(locale), { type: 'region' }).of(code) ?? code;
  } catch {
    return code;
  }
}

export function formatNumber(value: number, locale: Locale, digits = 1): string {
  return new Intl.NumberFormat(intlLocale(locale), { maximumFractionDigits: digits }).format(value);
}

export function formatWind(metar: Metar | undefined, locale: Locale = 'en'): string {
  if (!metar || metar.windKt === null) return '—';
  if (metar.windDir === null) return `${t(locale, 'weather.variable')} ${metar.windKt} kt`;
  return `${metar.windDir}° ${metar.windKt} kt`;
}

export function formatTemp(metar: Metar | undefined): string {
  return metar && metar.tempC !== null ? `${metar.tempC}°C` : '—';
}

export function formatObserved(metar: Metar | undefined, locale: Locale): string {
  if (!metar?.reportTime) return '—';
  return new Intl.DateTimeFormat(intlLocale(locale), {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'UTC',
  }).format(new Date(metar.reportTime));
}
