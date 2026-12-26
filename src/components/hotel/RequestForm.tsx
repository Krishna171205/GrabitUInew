'use client';

import { useState, type FormEvent } from 'react';
import type { HotelRequestType } from '@/content/hotels';
import { formatTime } from '@/lib/hotel/hours';
import { REQUEST_STEPS } from '@/lib/hotel/order';
import { ROOM_PATTERN, useHotelStay } from '@/store/hotelStay';
import { HotelIcon } from './HotelIcon';
import { useHotel } from './HotelProvider';
import { Stepper } from './Stepper';
import { useStay } from './useStay';
import s from './hotel.module.css';

/** Asks the team for one thing: how many, which, what time or in the guest's words. */
export function RequestForm({ type, onSent }: { type: HotelRequestType; onSent: (id: string) => void }) {
  const { hotel } = useHotel();
  const stay = useStay(hotel.slug);
  const sendRequest = useHotelStay((state) => state.sendRequest);
  const setRoom = useHotelStay((state) => state.setRoom);
  const ask = type.ask;
  const [count, setCount] = useState(1);
  const [picked, setPicked] = useState<string[]>([]);
  const [time, setTime] = useState('07:00');
  const [text, setText] = useState('');
  const [room, setRoomText] = useState('');
  const knownRoom = stay.room !== '';
  const to = knownRoom ? stay.room : room.trim().toUpperCase();
  const ready =
    ROOM_PATTERN.test(to) &&
    (ask.kind !== 'pick' || picked.length > 0) &&
    (ask.kind !== 'note' || text.trim() !== '') &&
    (ask.kind !== 'time' || time !== '');

  function toggle(option: string) {
    if (ask.kind !== 'pick') return;
    setPicked((now) =>
      ask.multi ? (now.includes(option) ? now.filter((o) => o !== option) : [...now, option]) : [option],
    );
  }

  /** What the team reads: "2 towels", "AC · it rattles", "7:30 AM". */
  function detail(): string {
    const extra = text.trim();
    switch (ask.kind) {
      case 'count':
        return `${count} ${count === 1 ? ask.noun[0] : ask.noun[1]}`;
      case 'pick':
        return [picked.join(', '), extra].filter(Boolean).join(' · ');
      case 'time':
        return formatTime(time);
      case 'note':
      case 'none':
        return extra;
    }
  }

  function send(event: FormEvent) {
    event.preventDefault();
    if (!ready) return;
    if (!knownRoom) setRoom(hotel.slug, to);
    const id = sendRequest(hotel.slug, {
      type: type.id,
      label: type.label,
      team: type.team,
      detail: detail(),
      room: to,
      steps: type.steps ?? [...REQUEST_STEPS],
    });
    onSent(id);
  }

  return (
    <form className={s.form} onSubmit={send}>
      <div className={s.reqHead}>
        <span className={s.reqIcon}>
          <HotelIcon name={type.icon} />
        </span>
        <p className={s.reqTo}>
          Goes to <strong>{type.team}</strong>
          {knownRoom && <> · Room {stay.room}</>}
        </p>
      </div>
      {type.hint && <p className={s.hint}>{type.hint}</p>}

      {ask.kind === 'count' && (
        <div className={s.countRow}>
          <span className={s.fieldLabel}>How many?</span>
          <Stepper value={count} min={1} max={ask.max} onChange={setCount} label={ask.noun[0]} />
        </div>
      )}

      {ask.kind === 'pick' && (
        <fieldset className={s.fieldset}>
          <legend className={s.fieldLabel}>
            {ask.prompt}
            {ask.multi && <span className={s.fieldNote}> Pick any</span>}
          </legend>
          <div className={s.chips}>
            {ask.options.map((option) => {
              const on = picked.includes(option);
              return (
                <button key={option} type="button" className={s.chip} aria-pressed={on} onClick={() => toggle(option)}>
                  {on && <HotelIcon name="check" />}
                  {option}
                </button>
              );
            })}
          </div>
        </fieldset>
      )}

      {ask.kind === 'time' && (
        <label className={s.field}>
          <span className={s.fieldLabel}>{ask.prompt}</span>
          <input
            className={`${s.input} ${s.timeInput}`}
            type="time"
            value={time}
            onChange={(event) => setTime(event.target.value)}
            required
          />
        </label>
      )}

      {(ask.kind === 'note' || type.note) && (
        <label className={s.field}>
          <span className={s.fieldLabel}>{ask.kind === 'note' ? ask.prompt : type.note}</span>
          <textarea
            className={s.textarea}
            value={text}
            onChange={(event) => setText(event.target.value)}
            rows={3}
            maxLength={300}
            required={ask.kind === 'note'}
          />
        </label>
      )}

      {!knownRoom && (
        <label className={s.field}>
          <span className={s.fieldLabel}>Your room number</span>
          <input
            className={s.input}
            value={room}
            onChange={(event) => setRoomText(event.target.value)}
            autoComplete="off"
            autoCapitalize="characters"
            maxLength={6}
            placeholder="412"
            required
          />
        </label>
      )}

      <button type="submit" className={s.primary} disabled={!ready}>
        <HotelIcon name="send" />
        Send request
      </button>
    </form>
  );
}
