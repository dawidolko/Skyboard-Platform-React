/*
 * Clearly labelled "not connected yet" state for a data source that needs the Worker or a
 * key. It never shows placeholder numbers.
 */
import { t, type MessageKey } from '../lib/i18n';
import { useLocale } from '../lib/router';

interface NotConnectedProps {
  titleKey: MessageKey;
  bodyKey: MessageKey;
}

export function NotConnected({ titleKey, bodyKey }: NotConnectedProps) {
  const locale = useLocale();
  return (
    <div className="notice" role="note">
      <p className="notice-title">{t(locale, titleKey)}</p>
      <p>{t(locale, bodyKey)}</p>
    </div>
  );
}
