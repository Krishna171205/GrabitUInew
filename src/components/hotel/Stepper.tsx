'use client';

import { HotelIcon } from './HotelIcon';
import s from './hotel.module.css';

/** − 2 +, for how many towels or plates of a dish. `label` names one: "towel", "Butter naan". */
export function Stepper({
  value,
  onChange,
  min = 0,
  max = 20,
  label,
  small,
}: {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  label: string;
  small?: boolean;
}) {
  return (
    <span className={small ? `${s.stepper} ${s.stepperSmall}` : s.stepper}>
      <button type="button" aria-label={`Remove one ${label}`} onClick={() => onChange(value - 1)} disabled={value <= min}>
        <HotelIcon name="minus" />
      </button>
      <span className={s.stepperValue} aria-live="polite">
        {value}
      </span>
      <button type="button" aria-label={`Add one ${label}`} onClick={() => onChange(value + 1)} disabled={value >= max}>
        <HotelIcon name="plus" />
      </button>
    </span>
  );
}
