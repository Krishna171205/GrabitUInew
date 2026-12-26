'use client';

import { useEffect, useRef, useState, type MouseEvent } from 'react';
import s from './hotel.module.css';

export interface HotelNavItem {
  /** The id of the section the link goes to. */
  id: string;
  label: string;
}

/**
 * A page's sections as a row of chips that sticks to the top of the screen, with the
 * section being read marked: the menu's courses, for one. On phones the row scrolls sideways and keeps that chip in
 * view. Without script the links still jump to their sections.
 */
export function HotelNav({ items, label = 'In this guide' }: { items: HotelNavItem[]; label?: string }) {
  const list = useRef<HTMLUListElement>(null);
  const [active, setActive] = useState<string | null>(null);
  // Which ends of the row have chips scrolled out of sight, for a fade that says so.
  const [more, setMore] = useState<'start' | 'end' | 'both' | undefined>(undefined);
  // After a tap, the chip tapped stays marked until the scroll it started has settled,
  // rather than each section it passes taking the mark in turn.
  const hold = useRef<{ on: boolean; timer?: number }>({ on: false });
  const ids = items.map((item) => item.id).join(' ');

  useEffect(() => {
    const order = ids.split(' ');
    let frame = 0;
    const measure = () => {
      frame = 0;
      const line = (list.current?.closest('nav')?.getBoundingClientRect().bottom ?? 0) + 24;
      let current: string | null = null;
      for (const id of order) {
        const top = document.getElementById(id)?.getBoundingClientRect().top;
        if (top !== undefined && top <= line) current = id;
      }
      // At the foot of the page the last sections can't scroll up as far as the line.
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
  }, [ids]);

  useEffect(() => {
    const row = list.current;
    if (!row) return;
    let frame = 0;
    const measure = () => {
      frame = 0;
      const start = row.scrollLeft > 4;
      const end = row.scrollLeft + row.clientWidth < row.scrollWidth - 4;
      setMore(start && end ? 'both' : start ? 'start' : end ? 'end' : undefined);
    };
    const onChange = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    measure();
    row.addEventListener('scroll', onChange, { passive: true });
    window.addEventListener('resize', onChange);
    return () => {
      cancelAnimationFrame(frame);
      row.removeEventListener('scroll', onChange);
      window.removeEventListener('resize', onChange);
    };
  }, []);

  // Keep the marked chip in view when the row is wider than the screen.
  useEffect(() => {
    const row = list.current;
    const chip = active ? row?.querySelector<HTMLElement>(`a[href="#${active}"]`) : null;
    if (!row || !chip) return;
    const box = row.getBoundingClientRect();
    const at = chip.getBoundingClientRect();
    if (at.left >= box.left + 8 && at.right <= box.right - 24) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    row.scrollBy({ left: at.left - box.left - 16, behavior: still ? 'auto' : 'smooth' });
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
    <nav className={s.nav} aria-label={label}>
      <ul ref={list} className={s.navList} data-more={more}>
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
    </nav>
  );
}
