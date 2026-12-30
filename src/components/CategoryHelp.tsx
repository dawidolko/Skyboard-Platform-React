/*
 * A small "what does it mean" button that opens the four flight categories in plain words
 * (Base UI popover: click, tap or keyboard, Escape closes it and returns the focus).
 */
import { Popover } from '@base-ui/react/popover';
import { t, type MessageKey } from '../lib/i18n';
import { useLocale } from '../lib/router';
import { CATEGORIES } from '../lib/types';
import { Icon } from './Icons';
import { Pill } from './Pill';

export function CategoryHelp() {
  const locale = useLocale();
  return (
    <Popover.Root>
      <Popover.Trigger className="help-btn" aria-label={t(locale, 'weather.explain')}>
        <Icon name="info" size={18} />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner className="popup-layer" sideOffset={8} collisionPadding={12}>
          <Popover.Popup className="popup help-popup">
            <Popover.Title className="help-title">{t(locale, 'weather.explain')}</Popover.Title>
            <dl className="help-list">
              {CATEGORIES.map((category) => (
                <div key={category}>
                  <dt>
                    <Pill category={category} />
                  </dt>
                  <dd>{t(locale, `cat.${category.toLowerCase()}Long` as MessageKey)}</dd>
                </div>
              ))}
            </dl>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
