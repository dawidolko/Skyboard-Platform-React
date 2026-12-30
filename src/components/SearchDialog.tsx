/*
 * Search from any page: a button in the header, or the "/" key and Ctrl or Command with K,
 * opens a dialog (Base UI) with the airport search. The focus starts in the field, stays in the
 * dialog and returns to where it was.
 */
import { Dialog } from '@base-ui/react/dialog';
import { useEffect, useState } from 'react';
import { t } from '../lib/i18n';
import { useLocale } from '../lib/router';
import { AirportSearch } from './AirportSearch';
import { Icon } from './Icons';

function typing(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))
  );
}

export function SearchDialog() {
  const locale = useLocale();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const handle = (event: KeyboardEvent) => {
      const palette = (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k';
      const slash = event.key === '/' && !event.ctrlKey && !event.metaKey && !typing(event.target);
      if (!palette && !slash) return;
      event.preventDefault();
      setOpen(true);
    };
    document.addEventListener('keydown', handle);
    return () => document.removeEventListener('keydown', handle);
  }, []);

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger
        className="tool-btn icon-btn search-btn"
        aria-label={t(locale, 'airports.searchLabel')}
        title={`${t(locale, 'airports.searchLabel')} (/)`}
      >
        <Icon name="search" />
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Backdrop className="backdrop" />
        <Dialog.Popup
          className="search-dialog"
          initialFocus={() => document.getElementById('dialog-q')}
        >
          <div className="dialog-head">
            <Dialog.Title className="dialog-title">
              {t(locale, 'airports.searchLabel')}
            </Dialog.Title>
            <Dialog.Close className="tool-btn icon-btn" aria-label={t(locale, 'search.close')}>
              <Icon name="close" />
            </Dialog.Close>
          </div>
          <AirportSearch
            id="dialog-q"
            label={t(locale, 'hero.searchLabel')}
            inline
            onDone={() => setOpen(false)}
          />
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
