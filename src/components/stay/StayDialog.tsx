'use client';

import { useId, useRef, type MouseEvent, type ReactNode } from 'react';
import { StayIcon } from './StayIcon';
import s from './stay.module.css';

/** A click on the dimmed page around a dialog closes it. */
export function closeOnBackdrop(event: MouseEvent<HTMLDialogElement>) {
  if (event.target === event.currentTarget) event.currentTarget.close();
}

const TRIGGER = { more: s.more, button: s.btn, small: s.small };

/**
 * A "Show more" that opens the rest in a dialog: centred on wide screens, a sheet from
 * the bottom on phones. The browser's own modal dialog keeps focus inside and closes on Esc.
 */
export function ShowMore({
  label,
  title,
  look = 'more',
  children,
}: {
  label: string;
  title: string;
  /** An underlined link with a chevron, an outlined button, or a small link for a heading's side. */
  look?: 'more' | 'button' | 'small';
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useId();
  return (
    <>
      <button type="button" className={TRIGGER[look]} onClick={() => dialog.current?.showModal()}>
        <span>{label}</span>
        {look === 'more' && <StayIcon name="chevron" />}
      </button>
      <dialog ref={dialog} className={s.dialog} aria-labelledby={heading} onClick={closeOnBackdrop}>
        <div className={s.dlgBar}>
          <button type="button" className={s.iconBtn} aria-label="Close" onClick={() => dialog.current?.close()}>
            <StayIcon name="close" />
          </button>
        </div>
        <div className={s.dlgBody}>
          <h2 id={heading} className={s.dlgTitle}>
            {title}
          </h2>
          {children}
        </div>
      </dialog>
    </>
  );
}
