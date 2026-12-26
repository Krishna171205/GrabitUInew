'use client';

import Link from 'next/link';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Hotel } from '@/content/hotels';
import { ROOM_PATTERN, useHotelStay } from '@/store/hotelStay';
import { DialGrid } from './DialGrid';
import { HotelIcon } from './HotelIcon';
import { RequestForm } from './RequestForm';
import { RoomForm } from './RoomForm';
import { Sheet, type SheetHandle } from './Sheet';
import s from './hotel.module.css';

type Panel =
  | { kind: 'room'; needName?: boolean }
  | { kind: 'request'; id: string }
  | { kind: 'dial' };

interface Note {
  text: string;
  link?: { href: string; label: string };
  key: number;
}

interface HotelContextValue {
  hotel: Hotel;
  /** The guide's root: /hotel/<slug>. */
  base: string;
  /** Opens the sheet that asks the team for something, by the request's id. */
  openRequest: (id: string) => void;
  /** Opens the room number form; `needName` asks for the last name too, to bill the room. */
  openRoom: (options?: { needName?: boolean }) => void;
  /** Opens the room phone's extensions. */
  openDial: () => void;
  /** A short line at the top of the screen that goes by itself. */
  toast: (text: string, link?: Note['link']) => void;
}

const HotelContext = createContext<HotelContextValue | null>(null);

export function useHotel(): HotelContextValue {
  const value = useContext(HotelContext);
  if (!value) throw new Error('useHotel() needs a HotelProvider around it');
  return value;
}

/**
 * Around every page of a hotel's guide: the hotel, the stay kept on the phone, and the one
 * sheet that every page asks for the room, a request or the room phone's numbers in.
 */
export function HotelProvider({ hotel, children }: { hotel: Hotel; children: ReactNode }) {
  const base = `/hotel/${hotel.slug}`;
  const sheet = useRef<SheetHandle>(null);
  const [panel, setPanel] = useState<Panel | null>(null);
  const [opened, setOpened] = useState(0);
  const [note, setNote] = useState<Note | null>(null);

  // Read back the stay kept on this phone, then take the room from the link on the room's
  // QR code (?room=412), and drop it from the address so a shared link doesn't carry it.
  useEffect(() => {
    let live = true;
    Promise.resolve(useHotelStay.persist.rehydrate()).then(() => {
      if (!live) return;
      const url = new URL(window.location.href);
      const room = url.searchParams.get('room');
      if (room === null) return;
      if (ROOM_PATTERN.test(room)) useHotelStay.getState().setRoom(hotel.slug, room);
      url.searchParams.delete('room');
      window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}${url.hash}`);
    });
    return () => {
      live = false;
    };
  }, [hotel.slug]);

  // Open the sheet once what's in it has rendered.
  useEffect(() => {
    if (panel) sheet.current?.open();
  }, [panel, opened]);

  useEffect(() => {
    if (!note) return;
    const timer = window.setTimeout(() => setNote(null), 5000);
    return () => window.clearTimeout(timer);
  }, [note]);

  const show = useCallback((next: Panel) => {
    setPanel(next);
    setOpened((n) => n + 1);
  }, []);
  const toast = useCallback((text: string, link?: Note['link']) => setNote({ text, link, key: Date.now() }), []);

  const value = useMemo<HotelContextValue>(
    () => ({
      hotel,
      base,
      openRequest: (id) => show({ kind: 'request', id }),
      openRoom: (options) => show({ kind: 'room', ...options }),
      openDial: () => show({ kind: 'dial' }),
      toast,
    }),
    [hotel, base, show, toast],
  );

  const request = panel?.kind === 'request' ? hotel.requests.find((r) => r.id === panel.id) : undefined;
  const title =
    panel?.kind === 'room' ? 'Your room' : panel?.kind === 'dial' ? 'From your room phone' : (request?.label ?? '');

  return (
    <HotelContext.Provider value={value}>
      {children}
      <Sheet ref={sheet} title={title} onClose={() => setPanel(null)}>
        {panel?.kind === 'room' && (
          <RoomForm key={opened} needName={panel.needName} onSaved={() => sheet.current?.close()} />
        )}
        {request && (
          <RequestForm
            key={opened}
            type={request}
            onSent={() => {
              sheet.current?.close();
              toast(`Request sent to ${request.team.toLowerCase()}`, { href: `${base}/requests`, label: 'Track it' });
            }}
          />
        )}
        {panel?.kind === 'dial' && <DialGrid dial={hotel.dial} note={hotel.dialNote} />}
      </Sheet>
      <div className={s.toastSlot} aria-live="polite">
        {note && (
          <p key={note.key} className={s.toast}>
            <HotelIcon name="check" />
            <span>{note.text}</span>
            {note.link && (
              <Link href={note.link.href} onClick={() => setNote(null)}>
                {note.link.label}
              </Link>
            )}
          </p>
        )}
      </div>
    </HotelContext.Provider>
  );
}
