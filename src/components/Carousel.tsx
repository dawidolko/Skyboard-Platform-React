/*
 * A horizontal strip of cards that snaps card by card. It scrolls with touch, a trackpad, the
 * keyboard (the strip is focusable, so the arrow keys move it) and two buttons inside the
 * frame that turn off at either end. The scroll is instant under prefers-reduced-motion. The
 * children are the list items.
 */
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { t } from '../lib/i18n';
import { useLocale } from '../lib/router';

interface CarouselProps {
  id: string;
  label: string;
  children: ReactNode;
}

export function Carousel({ id, label, children }: CarouselProps) {
  const locale = useLocale();
  const track = useRef<HTMLUListElement>(null);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(false);

  const update = useCallback(() => {
    const el = track.current;
    if (!el) return;
    setAtStart(el.scrollLeft <= 4);
    setAtEnd(el.scrollLeft + el.clientWidth >= el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, [update]);

  const move = (direction: 1 | -1) => {
    const el = track.current;
    if (!el) return;
    const card = el.querySelector('li');
    const step = card ? card.getBoundingClientRect().width + 16 : el.clientWidth * 0.8;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollBy({ left: direction * step, behavior: reduce ? 'auto' : 'smooth' });
  };

  return (
    <div className="carousel">
      <ul
        id={`${id}-track`}
        ref={track}
        className="carousel-track"
        tabIndex={0}
        aria-label={label}
        onScroll={update}
      >
        {children}
      </ul>
      <div className="carousel-controls">
        <button
          type="button"
          className="carousel-button"
          aria-controls={`${id}-track`}
          disabled={atStart}
          onClick={() => move(-1)}
        >
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">
            <path d="M15 6l-6 6 6 6" />
          </svg>
          <span className="sr-only">{t(locale, 'carousel.previous')}</span>
        </button>
        <button
          type="button"
          className="carousel-button"
          aria-controls={`${id}-track`}
          disabled={atEnd}
          onClick={() => move(1)}
        >
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">
            <path d="M9 6l6 6-6 6" />
          </svg>
          <span className="sr-only">{t(locale, 'carousel.next')}</span>
        </button>
      </div>
    </div>
  );
}
