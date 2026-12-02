/*
 * Scroll-spy: reports which section id is current (the last section whose top has passed the
 * sticky header), and keeps the URL hash in step without adding history entries.
 */
import { useEffect, useState } from 'react';

const OFFSET = 140;

export function useScrollSpy(ids: string[]): string {
  const [active, setActive] = useState(ids[0] ?? '');
  const key = ids.join('|');
  useEffect(() => {
    const list = key.split('|');
    const update = () => {
      let current = list[0];
      for (const id of list) {
        const node = document.getElementById(id);
        if (node && node.getBoundingClientRect().top <= OFFSET) current = id;
      }
      const atEnd =
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      if (atEnd && window.scrollY > 40) current = list[list.length - 1];
      setActive(current);
      if (window.scrollY > 40) {
        window.history.replaceState(
          null,
          '',
          `${window.location.pathname}${window.location.search}#${current}`,
        );
      }
    };
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(update);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    update();
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [key]);
  return active;
}
