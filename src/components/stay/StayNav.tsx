'use client';

import { useEffect, useRef, useState, type MouseEvent } from 'react';
import s from './stay.module.css';

export interface StayNavItem {
  /** The id of the part of the page the link goes to. */
  id: string;
  label: string;
}

/**
 * The page's menu: a bar of links that slides in at the top once the title and photos
 * (`after`) have scrolled away, with the part being read marked. On phones the row
 * scrolls sideways and keeps that link in view. Tabbing into it shows it too, and without
 * script its links still jump to their parts.
 */
export function StayNav({ items, after }: { items: StayNavItem[]; after: string }) {
  const list = useRef<HTMLUListElement>(null);
  const [active, setActive] = useState<string | null>(null);
  const [shown, setShown] = useState(false);
  // After a tap, the link tapped stays marked until the scroll it started has settled,
  // rather than each part it passes taking the mark in turn.
  const hold = useRef<{ on: boolean; timer?: number }>({ on: false });
  const ids = items.map((item) => item.id).join(' ');

  useEffect(() => {
    const order = ids.split(' ');
    let frame = 0;
    const measure = () => {
      frame = 0;
      setShown((document.getElementById(after)?.getBoundingClientRect().bottom ?? 0) < 0);
      const line = (list.current?.closest('nav')?.getBoundingClientRect().bottom ?? 0) + 24;
      let current: string | null = null;
      for (const id of order) {
        const top = document.getElementById(id)?.getBoundingClientRect().top;
        if (top !== undefined && top <= line) current = id;
      }
      // At the foot of the page the last parts can't scroll up as far as the line.
      const root = document.documentElement;
      if (current && window.scrollY + window.innerHeight >= root.scrollHeight - 4) current = order[order.length - 1];
      setActive(current);
    };
    const onScroll = () => {
      const held = hold.current;
      if (held.on) {
        window.clearTimeout(held.timer);
        held.timer = window.setTimeout(() => {
          held.on = false;
          measure();
        }, 160);
        return;
      }
      if (!frame) frame = requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    const held = hold.current;
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(held.timer);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [ids, after]);

  // Bring the marked link into view when the row is wider than the screen.
  useEffect(() => {
    const row = list.current;
    const link = active ? row?.querySelector<HTMLElement>(`a[href="#${active}"]`) : null;
    if (!row || !link) return;
    const box = row.getBoundingClientRect();
    const at = link.getBoundingClientRect();
    if (at.left >= box.left + 8 && at.right <= box.right - 40) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    row.scrollBy({ left: at.left - box.left - 24, behavior: still ? 'auto' : 'smooth' });
  }, [active]);

  function go(event: MouseEvent<HTMLAnchorElement>, id: string) {
    const target = document.getElementById(id);
    if (!target) return;
    event.preventDefault();
    const held = hold.current;
    held.on = true;
    window.clearTimeout(held.timer);
    // Let go even if there was nothing to scroll.
    held.timer = window.setTimeout(() => {
      held.on = false;
    }, 1000);
    setActive(id);
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'start' });
  }

  return (
    <nav className={s.nav} data-shown={shown} aria-label="On this page">
      <div className={s.navIn}>
        <ul ref={list} className={s.navList}>
          {items.map((item) => (
            <li key={item.id}>
              <a
                href={`#${item.id}`}
                className={s.navLink}
                aria-current={active === item.id ? 'true' : undefined}
                onClick={(event) => go(event, item.id)}
              >
                {item.label}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
}
