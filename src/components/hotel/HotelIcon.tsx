import type { ReactNode } from 'react';
import type { HotelOwnIcon, HotelIconName } from '@/content/hotels';
import { StayIcon, type IconName } from '@/components/stay/StayIcon';

/**
 * The hotel guide's line icons: the stay guide's set, plus the few a hotel needs that a home
 * doesn't (key card, front-desk bell, luggage, safe). Same 24px grid, 1.5px stroke and round
 * ends, so the two sets sit together.
 */
const PATHS: Record<HotelOwnIcon, ReactNode> = {
  plus: <path d="M12 5v14M5 12h14" />,
  minus: <path d="M5 12h14" />,
  wrench: (
    <path d="M14.6 6.4a4.2 4.2 0 0 0-5.3 5.3l-5.5 5.5a1.8 1.8 0 0 0 2.5 2.5l5.5-5.5a4.2 4.2 0 0 0 5.3-5.3l-2.5 2.5-2.2-.3-.3-2.2z" />
  ),
  cloche: (
    <>
      <path d="M4 17a8 8 0 0 1 16 0z" />
      <path d="M2.5 19.5h19M12 9V7.6" />
      <circle cx="12" cy="6.4" r="1.2" />
    </>
  ),
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" />
    </>
  ),
  send: <path d="M21 3 10.5 13.5M21 3l-6.5 18-4-7.5L3 9.5z" />,
  walk: (
    <>
      <circle cx="13.5" cy="4.5" r="1.8" />
      <path d="m9.5 21 2.6-6.6M12.1 14.4l-1.4-3.6 3-2.8 1.8 3.4 3 1.4M10.7 10.8 7.5 12.6V16M13.6 14.6 16 21" />
    </>
  ),
  edit: <path d="M4 20v-3.5L15.5 5a2.1 2.1 0 0 1 3 3L7 19.5zM13.5 7l3 3" />,
  key: (
    <>
      <circle cx="7.5" cy="16.5" r="4" />
      <path d="m10.3 13.7 9.2-9.2M16.5 7.5 19 10M14 10l2 2" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </>
  ),
  luggage: (
    <>
      <rect x="5" y="7.5" width="14" height="12" rx="2" />
      <path d="M9 7.5v-2A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5v2M9 11v5M15 11v5M8 19.5V21M16 19.5V21" />
    </>
  ),
  bell: (
    <>
      <path d="M5.5 16.5a6.5 6.5 0 0 1 13 0" />
      <path d="M3.5 16.5h17M4.5 19.5h15M12 10V7.5M10.5 7.5h3" />
    </>
  ),
  plane: (
    <path d="M12 3c.83 0 1.5.67 1.5 1.5v5l7 4v2l-7-2v4l2 1.5v1.5l-3.5-1-3.5 1V19l2-1.5v-4l-7 2v-2l7-4v-5C10.5 3.67 11.17 3 12 3z" />
  ),
  receipt: (
    <>
      <path d="M6 3.5h12v17l-2-1.25-2 1.25-2-1.25-2 1.25-2-1.25-2 1.25z" />
      <path d="M9 8h6M9 11.5h6M9 15h3.5" />
    </>
  ),
  idcard: (
    <>
      <rect x="3" y="5.5" width="18" height="13" rx="2" />
      <circle cx="8.5" cy="11" r="2" />
      <path d="M5.5 16a3 3 0 0 1 6 0M14 10h4M14 13.5h3" />
    </>
  ),
  passport: (
    <>
      <rect x="5" y="3" width="14" height="18" rx="2" />
      <circle cx="12" cy="10.5" r="3.5" />
      <path d="M8.5 10.5h7M12 7c-.9 1-1.4 2.2-1.4 3.5S11.1 13 12 14c.9-1 1.4-2.2 1.4-3.5S12.9 8 12 7zM9 17.5h6" />
    </>
  ),
  card: (
    <>
      <rect x="2.5" y="5.5" width="19" height="13" rx="2" />
      <path d="M2.5 10h19M6 15h4" />
    </>
  ),
  briefcase: (
    <>
      <rect x="3" y="7.5" width="18" height="12" rx="2" />
      <path d="M9 7.5v-2A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5v2M3 12.5h18" />
    </>
  ),
  safe: (
    <>
      <rect x="4" y="4" width="16" height="15" rx="2" />
      <circle cx="12" cy="11.5" r="3" />
      <path d="M12 8.5v1M12 13.5v1M9 11.5h1M14 11.5h1M6.5 19v1.5M17.5 19v1.5" />
    </>
  ),
  spa: (
    <>
      <path d="M12 19.5c-3-1.5-5-4.2-5-7.5 0-2.4 2-5 5-7.5 3 2.5 5 5.1 5 7.5 0 3.3-2 6-5 7.5z" />
      <path d="M12 19.5c-3.5 0-7.5-1.6-8.5-5.5 1.6-.5 3-.6 4.2-.3M12 19.5c3.5 0 7.5-1.6 8.5-5.5-1.6-.5-3-.6-4.2-.3" />
    </>
  ),
  air: <path d="M3.5 9h10a2.5 2.5 0 1 0-2.5-2.5M3.5 13h14a2.5 2.5 0 1 1-2.5 2.5M3.5 17h6" />,
  pool: (
    <>
      <path d="M3 18c1.5 0 1.5 1 3 1s1.5-1 3-1 1.5 1 3 1 1.5-1 3-1 1.5 1 3 1 1.5-1 3-1" />
      <path d="M8 15V6a2 2 0 0 1 4 0M14 15V6a2 2 0 0 1 4 0M8 9h6M8 12.5h6" />
    </>
  ),
  dnd: (
    <>
      <rect x="6.5" y="9" width="11" height="12" rx="1.5" />
      <circle cx="12" cy="6" r="2.75" />
      <path d="M9.5 15h5" />
    </>
  ),
  towel: (
    <>
      <path d="M3.5 5.5h17" />
      <path d="M6.5 5.5v13A1.5 1.5 0 0 0 8 20h8a1.5 1.5 0 0 0 1.5-1.5v-13M6.5 15.5h11" />
    </>
  ),
  rupee: <path d="M7 4h10M7 8h10M9.5 4h1c2.5 0 4 1.6 4 4s-1.5 4-4 4H7.5l7 8" />,
  temple: (
    <>
      <path d="M12 2.5V5" />
      <path d="M12 5c-2.6 1.6-5 3.6-5 7h10c0-3.4-2.4-5.4-5-7z" />
      <path d="M5.5 12h13v8.5h-13zM10 20.5V17a2 2 0 0 1 4 0v3.5" />
    </>
  ),
  bag: (
    <>
      <path d="M5.5 8h13l-1 12.5h-11z" />
      <path d="M9 10V6.5a3 3 0 0 1 6 0V10" />
    </>
  ),
  wheelchair: (
    <>
      <circle cx="10" cy="4.5" r="1.5" />
      <path d="M10 7.5v6h5.5l2.5 5" />
      <path d="M7.5 10.5a5 5 0 1 0 7 6.5" />
    </>
  ),
  fog: (
    <>
      <path d="M6 13a5 5 0 0 1 9.7-1.7A3.5 3.5 0 0 1 19 13" />
      <path d="M3.5 16.5h17M6 20h12" />
    </>
  ),
  plug: (
    <>
      <path d="M9 3.5v4M15 3.5v4" />
      <path d="M6.5 7.5h11V11a5.5 5.5 0 0 1-11 0zM12 16.5v4" />
    </>
  ),
  alert: (
    <>
      <path d="M12 4 2.8 19.5h18.4z" />
      <path d="M12 10v4.5M12 17.25h.01" />
    </>
  ),
  mail: (
    <>
      <rect x="3" y="5.5" width="18" height="13" rx="2" />
      <path d="m3.5 7 8.5 6 8.5-6" />
    </>
  ),
  moon: <path d="M19.5 14.5A8 8 0 1 1 9.5 4.5a6.5 6.5 0 0 0 10 10z" />,
  doctor: (
    <>
      <path d="M6 3.5v5a4 4 0 0 0 8 0v-5" />
      <path d="M10 12.5v2a5 5 0 0 0 10 0V13" />
      <circle cx="20" cy="11" r="2" />
    </>
  ),
  chat: <path d="M4 5.5h16v11H9l-5 4z" />,
  language: (
    <>
      <path d="M3.5 5.5h9M8 3.5v2M10.5 5.5c-.6 3.8-3 6.8-6.5 8.5M6 9c1 2 2.7 3.6 5 4.5" />
      <path d="m12.5 20.5 4-9 4 9M14 17h5" />
    </>
  ),
};

/** Draws a hotel icon by name, or hands the name to the stay guide's set. */
export function HotelIcon({ name, className }: { name: HotelIconName | IconName; className?: string }) {
  const own = (PATHS as Partial<Record<string, ReactNode>>)[name];
  if (own === undefined) return <StayIcon name={name as IconName} className={className} />;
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
      {own}
    </svg>
  );
}
