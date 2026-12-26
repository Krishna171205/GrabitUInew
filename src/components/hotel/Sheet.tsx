'use client';

import { forwardRef, useId, useImperativeHandle, useRef, type ReactNode } from 'react';
import { HotelIcon } from './HotelIcon';
import s from './hotel.module.css';

export interface SheetHandle {
  open: () => void;
  close: () => void;
}

/**
 * A panel that slides up from the bottom on phones and sits in the middle on wide screens.
 * It is the browser's own modal dialog, so focus stays inside, Esc closes it and focus goes
 * back where it was; a tap on the dimmed page around it closes it too.
 */
export const Sheet = forwardRef<SheetHandle, { title: string; children: ReactNode; onClose?: () => void }>(
  function Sheet({ title, children, onClose }, ref) {
    const dialog = useRef<HTMLDialogElement>(null);
    const heading = useId();
    useImperativeHandle(
      ref,
      () => ({
        open: () => {
          const d = dialog.current;
          if (d && !d.open) d.showModal();
        },
        close: () => dialog.current?.close(),
      }),
      [],
    );
    return (
      <dialog
        ref={dialog}
        className={s.sheet}
        aria-labelledby={heading}
        onClose={onClose}
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
      >
        <div className={s.sheetIn}>
          <div className={s.sheetHead}>
            <h2 id={heading} className={s.sheetTitle}>
              {title}
            </h2>
            <button type="button" className={s.sheetX} aria-label="Close" onClick={() => dialog.current?.close()}>
              <HotelIcon name="close" />
            </button>
          </div>
          <div className={s.sheetBody}>{children}</div>
        </div>
      </dialog>
    );
  },
);
