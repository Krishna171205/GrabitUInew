import type { ReactNode } from 'react';
import type { StayIconName } from '@/content/stays';

/** Line icons for the guest guide: 24px grid, 1.5px stroke, round ends. Drawn here, not from an icon font. */
export type IconName = StayIconName | 'share' | 'check' | 'copy' | 'phone' | 'chevron' | 'person';

const PATHS: Record<IconName, ReactNode> = {
  quiet: (
    <>
      <path d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z" />
      <path d="m16 9.5 5 5m0-5-5 5" />
    </>
  ),
  speaker: (
    <>
      <rect x="6" y="3" width="12" height="18" rx="2.5" />
      <circle cx="12" cy="14.5" r="3.25" />
      <circle cx="12" cy="7.5" r="1.25" />
    </>
  ),
  guests: (
    <>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 20.5a6.5 6.5 0 0 1 13 0" />
      <path d="M19 8v6m-3-3h6" />
    </>
  ),
  motor: <path d="M12 3.5s5.5 6.1 5.5 10.3a5.5 5.5 0 0 1-11 0C6.5 9.6 12 3.5 12 3.5z" />,
  walls: (
    <>
      <rect x="3.5" y="5" width="17" height="14" rx="2" />
      <path d="m3.5 16 5-5 4.5 4.5 2.5-2.5 5 5" />
      <circle cx="15.5" cy="9" r="1.25" />
    </>
  ),
  garbage: (
    <>
      <path d="M4 6.5h16" />
      <path d="M9.5 6.5V4.75c0-.7.55-1.25 1.25-1.25h2.5c.7 0 1.25.55 1.25 1.25V6.5" />
      <path d="m6 6.5 1 12.6A1.5 1.5 0 0 0 8.5 20.5h7a1.5 1.5 0 0 0 1.5-1.4L18 6.5" />
      <path d="M10 10.5v6m4-6v6" />
    </>
  ),
  power: (
    <>
      <path d="M12 3v8.5" />
      <path d="M7.05 6.4a7 7 0 1 0 9.9 0" />
    </>
  ),
  deposit: (
    <>
      <rect x="2.5" y="6" width="19" height="12" rx="2" />
      <circle cx="12" cy="12" r="2.5" />
      <path d="M6 12h.01M18 12h.01" />
    </>
  ),
  damage: (
    <>
      <path d="M10.3 4.4 2.8 17.5a2 2 0 0 0 1.7 3h15a2 2 0 0 0 1.7-3L13.7 4.4a2 2 0 0 0-3.4 0z" />
      <path d="M12 9.5v4m0 3.5h.01" />
    </>
  ),
  clean: (
    <>
      <path d="M10 3.5 11.6 8 16 9.5l-4.4 1.5L10 15.5 8.4 11 4 9.5 8.4 8z" />
      <path d="m17.5 14 .8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z" />
    </>
  ),
  eat: (
    <>
      <path d="M6 3v6a2.5 2.5 0 0 0 5 0V3M8.5 3v18" />
      <path d="M17.5 21V3c-2 1.5-3 4-3 7v3.5h3" />
    </>
  ),
  explore: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="m15.5 8.5-2 5-5 2 2-5z" />
    </>
  ),
  essentials: (
    <>
      <path d="M5 8h14l-1 12.4a1 1 0 0 1-1 .9H7a1 1 0 0 1-1-.9z" />
      <path d="M9 10V6.5a3 3 0 0 1 6 0V10" />
    </>
  ),
  share: (
    <>
      <path d="M12 3.5v11m-4-7 4-4 4 4" />
      <path d="M5.5 12v7a1.5 1.5 0 0 0 1.5 1.5h10a1.5 1.5 0 0 0 1.5-1.5v-7" />
    </>
  ),
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  copy: (
    <>
      <rect x="8" y="8" width="12.5" height="12.5" rx="2" />
      <path d="M16 8V5.5A1.5 1.5 0 0 0 14.5 4h-9A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16H8" />
    </>
  ),
  phone: (
    <path d="M5 4h3.5l1.7 4.3-2.2 1.4a11 11 0 0 0 6.3 6.3l1.4-2.2 4.3 1.7V19a1.5 1.5 0 0 1-1.6 1.5A16.5 16.5 0 0 1 3.5 5.6 1.5 1.5 0 0 1 5 4z" />
  ),
  chevron: <path d="m9 5 7 7-7 7" />,
  person: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4.5 20.5a7.5 7.5 0 0 1 15 0" />
    </>
  ),
};

export function StayIcon({ name, className }: { name: IconName; className?: string }) {
  return (
    <svg
      className={className}
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {PATHS[name]}
    </svg>
  );
}
