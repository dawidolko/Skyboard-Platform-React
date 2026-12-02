/*
 * Focus management for the mobile drawer: traps Tab inside a container while it is open,
 * closes it on Escape and returns focus to the element that opened it.
 */
import { useEffect, type RefObject } from 'react';

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function useFocusTrap(
  active: boolean,
  containerRef: RefObject<HTMLElement | null>,
  onClose: () => void,
  returnRef: RefObject<HTMLElement | null>,
): void {
  useEffect(() => {
    if (!active) return;
    const container = containerRef.current;
    if (!container) return;
    const items = () => Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE));
    items()[0]?.focus();
    const handle = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== 'Tab') return;
      const list = [...items(), ...(returnRef.current ? [returnRef.current] : [])];
      if (list.length === 0) return;
      const first = list[0];
      const last = list[list.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', handle);
    const opener = returnRef.current;
    return () => {
      document.removeEventListener('keydown', handle);
      opener?.focus();
    };
  }, [active, containerRef, onClose, returnRef]);
}
