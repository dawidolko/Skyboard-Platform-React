/*
 * Bilingual Polish/English translation helper for Skyboard.
 */
import en from '../../lang/en.json';
import pl from '../../lang/pl.json';

export type Locale = 'pl' | 'en';
export type MessageKey = keyof typeof en;

const DICTIONARIES: Record<Locale, Record<MessageKey, string>> = { pl, en };

export function t(
  locale: Locale,
  key: MessageKey,
  params?: Record<string, string | number>,
): string {
  const template = DICTIONARIES[locale][key] ?? DICTIONARIES.en[key] ?? key;
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (_, token: string) =>
    Object.hasOwn(params, token) ? String(params[token]) : `{${token}}`,
  );
}

export function intlLocale(locale: Locale): string {
  return locale === 'pl' ? 'pl-PL' : 'en-GB';
}
