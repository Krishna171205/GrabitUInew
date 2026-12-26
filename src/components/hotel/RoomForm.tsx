'use client';

import { useState, type FormEvent } from 'react';
import { ROOM_PATTERN, useHotelStay } from '@/store/hotelStay';
import { useHotel } from './HotelProvider';
import { useStay } from './useStay';
import s from './hotel.module.css';

/** The guest's room number, and the last name that lets them put food on the room's bill. */
export function RoomForm({ needName, onSaved }: { needName?: boolean; onSaved: () => void }) {
  const { hotel } = useHotel();
  const stay = useStay(hotel.slug);
  const setRoom = useHotelStay((state) => state.setRoom);
  const [room, setRoomText] = useState(stay.room);
  const [name, setName] = useState(stay.lastName);
  const roomOk = ROOM_PATTERN.test(room.trim());
  const nameOk = !needName || name.trim() !== '';

  function save(event: FormEvent) {
    event.preventDefault();
    if (!roomOk || !nameOk) return;
    setRoom(hotel.slug, room, name);
    onSaved();
  }

  return (
    <form className={s.form} onSubmit={save}>
      <p className={s.formLede}>So we know where to bring things. It stays on this phone.</p>
      <label className={s.field}>
        <span className={s.fieldLabel}>Room number</span>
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
      <label className={s.field}>
        <span className={s.fieldLabel}>Last name on the booking{needName ? '' : ' (optional)'}</span>
        <input
          className={s.input}
          value={name}
          onChange={(event) => setName(event.target.value)}
          autoComplete="family-name"
          maxLength={40}
          placeholder="As on your booking"
          required={needName}
        />
        <span className={s.fieldHint}>We check it against the room before adding anything to its bill.</span>
      </label>
      <button type="submit" className={s.primary} disabled={!roomOk || !nameOk}>
        Save
      </button>
    </form>
  );
}
