import type { ReactNode } from 'react';
import type { StayIconName } from '@/content/stays';

/** Line icons for the guest guide: 24px grid, 1.5px stroke, round ends. Drawn here, not from an icon font. */
export type IconName =
  | StayIconName
  | 'share'
  | 'check'
  | 'copy'
  | 'phone'
  | 'chevron'
  | 'back'
  | 'close'
  | 'person'
  | 'grid'
  | 'external'
  | 'pause'
  | 'play'
  | 'star'
  | 'instagram';

const bottle = (
  <>
    <path d="M8.5 9.5h7A1.5 1.5 0 0 1 17 11v9a1.5 1.5 0 0 1-1.5 1.5h-7A1.5 1.5 0 0 1 7 20v-9a1.5 1.5 0 0 1 1.5-1.5z" />
    <path d="M10 9.5v-3h4v3M12 6.5v-3h3.5" />
  </>
);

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
  pets: (
    <>
      <circle cx="6.5" cy="10.5" r="1.75" />
      <circle cx="10" cy="6.5" r="1.75" />
      <circle cx="14" cy="6.5" r="1.75" />
      <circle cx="17.5" cy="10.5" r="1.75" />
      <path d="M12 12c-2.9 0-5.5 3.6-5.5 5.7 0 1.5 1.2 2.5 2.7 2.5 1 0 1.8-.5 2.8-.5s1.8.5 2.8.5c1.5 0 2.7-1 2.7-2.5 0-2.1-2.6-5.7-5.5-5.7z" />
    </>
  ),
  smoke: (
    <>
      <rect x="2.5" y="14" width="19" height="4" rx="1" />
      <path d="M16.5 14v4" />
      <path d="M17.5 11c0-1.5-1.5-1.5-1.5-3s1.5-1.5 1.5-3m3 6c0-1.5-1.5-1.5-1.5-3s1.5-1.5 1.5-3" />
    </>
  ),
  camera: (
    <>
      <path d="M4 7.5h3L8.5 5h7L17 7.5h3A1.5 1.5 0 0 1 21.5 9v9.5A1.5 1.5 0 0 1 20 20H4a1.5 1.5 0 0 1-1.5-1.5V9A1.5 1.5 0 0 1 4 7.5z" />
      <circle cx="12" cy="13.5" r="3.5" />
    </>
  ),
  door: (
    <>
      <path d="M5.5 20.5v-16A1.5 1.5 0 0 1 7 3h10a1.5 1.5 0 0 1 1.5 1.5v16" />
      <path d="M3.5 20.5h17M15 12h.01" />
    </>
  ),
  heart: <path d="M12 20s-7.5-4.6-7.5-10A4.25 4.25 0 0 1 12 7.4a4.25 4.25 0 0 1 7.5 2.6c0 5.4-7.5 10-7.5 10z" />,
  home: (
    <>
      <path d="M3.5 10.5 12 3.5l8.5 7" />
      <path d="M5.5 9v11.5h13V9" />
      <path d="M10 20.5v-6h4v6" />
    </>
  ),
  pin: (
    <>
      <path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z" />
      <circle cx="12" cy="9.5" r="2.5" />
    </>
  ),
  alarm: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="3" />
      <path d="M12 6v.01M12 18v.01M6 12h.01M18 12h.01" />
    </>
  ),
  pot: (
    <>
      <path d="M4.5 10.5h15V16a4 4 0 0 1-4 4h-7a4 4 0 0 1-4-4z" />
      <path d="M2.5 10.5h2m15 0h2" />
      <path d="M9.5 4c-.6.8-.6 1.7 0 2.5M14.5 4c-.6.8-.6 1.7 0 2.5" />
    </>
  ),
  wifi: (
    <>
      <path d="M2.5 9a14 14 0 0 1 19 0" />
      <path d="M5.5 12.5a9.5 9.5 0 0 1 13 0" />
      <path d="M8.6 15.9a5 5 0 0 1 6.8 0" />
      <path d="M12 19.5h.01" />
    </>
  ),
  desk: (
    <>
      <rect x="7" y="3.5" width="10" height="7" rx="1" />
      <path d="M12 10.5V13M3 13h18M5 13v7.5m14-7.5v7.5" />
    </>
  ),
  car: (
    <>
      <path d="M3.5 13.5 5.3 8.3A2 2 0 0 1 7.2 7h9.6a2 2 0 0 1 1.9 1.3l1.8 5.2V18h-17z" />
      <path d="M5.5 18v2m13-2v2M3.5 13.5h17M7.5 15.75h.01m8.99 0h.01" />
    </>
  ),
  tv: (
    <>
      <rect x="2.5" y="4.5" width="19" height="13" rx="1.5" />
      <path d="M8 21h8M12 17.5V21" />
    </>
  ),
  washer: (
    <>
      <rect x="4" y="2.5" width="16" height="19" rx="2" />
      <circle cx="12" cy="13.5" r="4.5" />
      <path d="M7 6h.01M10 6h.01" />
    </>
  ),
  snow: (
    <>
      <path d="M12 2.5v19M3.8 7.25l16.4 9.5M3.8 16.75l16.4-9.5" />
      <path d="m9.5 4.5 2.5 2 2.5-2m-5 15 2.5-2 2.5 2" />
    </>
  ),
  fridge: (
    <>
      <rect x="5.5" y="2.5" width="13" height="19" rx="2" />
      <path d="M5.5 10h13M8.5 5.5v2m0 5.5v3" />
    </>
  ),
  spray: (
    <>
      <path d="M8 10h6v10.5a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1z" />
      <path d="M9 10V6.5h4V10M13 6.5h2.5L17 8" />
      <path d="M19 4.5h.01M20.5 7h.01M20.5 2.5h.01" />
    </>
  ),
  bottle,
  drop: <path d="M12 3.5s5.5 6.1 5.5 10.3a5.5 5.5 0 0 1-11 0C6.5 9.6 12 3.5 12 3.5z" />,
  hanger: (
    <>
      <path d="M10 6a2 2 0 1 1 2 2v1.5" />
      <path d="m12 9.5 8.4 6.2a.9.9 0 0 1-.5 1.6H4.1a.9.9 0 0 1-.5-1.6z" />
    </>
  ),
  bed: (
    <>
      <path d="M3 20v-3.5h18V20" />
      <path d="M3 16.5V12a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4.5" />
      <path d="M5 10V6.5A1.5 1.5 0 0 1 6.5 5h11A1.5 1.5 0 0 1 19 6.5V10" />
      <path d="M8 10V8.5h3V10m2 0V8.5h3V10" />
    </>
  ),
  pillow: (
    <path d="M4.5 6.5c3-1.3 12-1.3 15 0 1.3 3.7 1.3 7.3 0 11-3 1.3-12 1.3-15 0-1.3-3.7-1.3-7.3 0-11z" />
  ),
  blinds: (
    <>
      <path d="M3.5 3.5h17M5 3.5v14h14v-14" />
      <path d="M5 7.5h14M5 11.5h14M5 15.5h14M12 17.5v3" />
    </>
  ),
  iron: (
    <>
      <path d="M2.5 17h18v-2.5a5 5 0 0 0-5-5h-8C5 9.5 2.5 13 2.5 17z" />
      <path d="M9 9.5V7h8.5" />
    </>
  ),
  wardrobe: (
    <>
      <rect x="4.5" y="2.5" width="15" height="17" rx="1.5" />
      <path d="M12 2.5v17M10 10v2.5m4-2.5v2.5M6.5 19.5v2m11-2v2" />
    </>
  ),
  game: (
    <>
      <path d="M7.5 7.5h9a4.5 4.5 0 0 1 4.4 5.4l-.7 3.6a2.5 2.5 0 0 1-4.4 1L14 15.5h-4l-1.8 2a2.5 2.5 0 0 1-4.4-1l-.7-3.6a4.5 4.5 0 0 1 4.4-5.4z" />
      <path d="M8 10.5v3m-1.5-1.5h3M15.5 11h.01M17 13h.01" />
    </>
  ),
  dumbbell: <path d="M6.5 7v10M17.5 7v10M3.5 9.5v5M20.5 9.5v5M6.5 12h11" />,
  book: (
    <>
      <path d="M12 6.5C10 5 7 4.5 3.5 5v13.5c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5c-3.5-.5-6.5 0-8.5 1.5z" />
      <path d="M12 6.5V20" />
    </>
  ),
  fan: (
    <>
      <circle cx="12" cy="12" r="1.75" />
      <path d="M12 10.25c-.6-3.2.3-6.5 2.6-6.7 2.1.4 1.6 4.3-2.6 6.7zM13.5 12.9c3 1 5.6 3.4 4.7 5.6-1.6 1.3-4.5-1.1-4.7-5.6zM10.5 12.9c-2.4 2.1-5.6 3.2-7.1 1.4-.4-2.1 3.1-3.3 7.1-1.4z" />
    </>
  ),
  thermo: (
    <>
      <path d="M14 14.5V5a2 2 0 0 0-4 0v9.5a4 4 0 1 0 4 0z" />
      <path d="M12 9v8" />
    </>
  ),
  firstaid: (
    <>
      <rect x="3" y="6.5" width="18" height="13" rx="2" />
      <path d="M9 6.5V5a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 5v1.5M12 10v6m-3-3h6" />
    </>
  ),
  microwave: (
    <>
      <rect x="2.5" y="5" width="19" height="14" rx="1.5" />
      <rect x="5" y="7.5" width="10" height="9" rx="1" />
      <path d="M18 8.5v.01M18 11.5v.01M18 14v2.5" />
    </>
  ),
  stove: (
    <>
      <rect x="3.5" y="3.5" width="17" height="17" rx="2" />
      <circle cx="8.5" cy="8.5" r="2" />
      <circle cx="15.5" cy="8.5" r="2" />
      <circle cx="8.5" cy="15.5" r="2" />
      <circle cx="15.5" cy="15.5" r="2" />
    </>
  ),
  kettle: (
    <>
      <path d="M5 20.5h12.5l-1.2-9a3 3 0 0 0-3-2.5h-4.1a3 3 0 0 0-3 2.5z" />
      <path d="M9.5 9V7.5h3.5V9M16.7 11.5l2.3-1.5v4.5l-1.6 2.5M5.6 13H3.5" />
    </>
  ),
  blender: (
    <>
      <path d="M7 3.5h10l-1.5 10h-7z" />
      <path d="M8 13.5h8l1 7H7z" />
      <path d="M12 17v.01" />
    </>
  ),
  table: <path d="M2.5 8.5h19M5 8.5V20m14-11.5V20M5 13h14" />,
  essentials: (
    <>
      <path d="M5 8h14l-1 12.4a1 1 0 0 1-1 .9H7a1 1 0 0 1-1-.9z" />
      <path d="M9 10V6.5a3 3 0 0 1 6 0V10" />
    </>
  ),
  globe: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3c2.4 2.5 3.7 5.5 3.7 9s-1.3 6.5-3.7 9c-2.4-2.5-3.7-5.5-3.7-9S9.6 5.5 12 3z" />
    </>
  ),
  eat: (
    <>
      <path d="M6 3v6a2.5 2.5 0 0 0 5 0V3M8.5 3v18" />
      <path d="M17.5 21V3c-2 1.5-3 4-3 7v3.5h3" />
    </>
  ),
  cup: (
    <>
      <path d="M4.5 9h12v5.5a5 5 0 0 1-5 5h-2a5 5 0 0 1-5-5z" />
      <path d="M16.5 10.5H18a2.5 2.5 0 0 1 0 5h-1.8M8.5 3.5V6m4-2.5V6" />
    </>
  ),
  glass: (
    <>
      <path d="M6.5 3.5h11L16 11a4 4 0 0 1-8 0z" />
      <path d="M12 15v5.5M8.5 20.5h7M6.9 7.5h10.2" />
    </>
  ),
  cake: (
    <>
      <path d="M4 20.5h16v-7a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2z" />
      <path d="M4 15.5c1.3 1 2.7 1 4 0s2.7-1 4 0 2.7 1 4 0 2.7-1 4 0M12 11.5V8m0-3v.01" />
    </>
  ),
  pizza: (
    <>
      <path d="M12 21 3.5 6.5a15 15 0 0 1 17 0z" />
      <path d="M5.3 9.6a12 12 0 0 1 13.4 0M11 12.5h.01M13.5 15h.01" />
    </>
  ),
  store: (
    <>
      <path d="M3.5 9.5 5 4h14l1.5 5.5" />
      <path d="M3.5 9.5a2.8 2.8 0 0 0 5.67 0 2.8 2.8 0 0 0 5.66 0 2.8 2.8 0 0 0 5.67 0" />
      <path d="M5 11.5v9h14v-9M10 20.5v-5h4v5" />
    </>
  ),
  film: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M7 4v16M17 4v16M3 8h4M3 12h4M3 16h4M17 8h4M17 12h4M17 16h4" />
    </>
  ),
  tree: (
    <>
      <path d="M12 3 6 11h3l-4 6h14l-4-6h3z" />
      <path d="M12 17v4" />
    </>
  ),
  flag: (
    <>
      <path d="M6 21V3.5" />
      <path d="M6 4h11l-2.5 4 2.5 4H6" />
    </>
  ),
  mic: (
    <>
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" />
    </>
  ),
  target: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="4.5" />
      <path d="M12 12h.01" />
    </>
  ),
  museum: <path d="M3 9.5 12 4l9 5.5M5.5 10.5v7.5m4.33-7.5v7.5m4.34-7.5v7.5m4.33-7.5v7.5M3.5 20.5h17" />,
  water: (
    <path d="M3 8.5c1.5-1.3 3-1.3 4.5 0s3 1.3 4.5 0 3-1.3 4.5 0 3 1.3 4.5 0M3 13c1.5-1.3 3-1.3 4.5 0s3 1.3 4.5 0 3-1.3 4.5 0 3 1.3 4.5 0M3 17.5c1.5-1.3 3-1.3 4.5 0s3 1.3 4.5 0 3-1.3 4.5 0 3 1.3 4.5 0" />
  ),
  explore: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="m15.5 8.5-2 5-5 2 2-5z" />
    </>
  ),
  hospital: (
    <>
      <rect x="3.5" y="3.5" width="17" height="17" rx="3" />
      <path d="M12 8v8m-4-4h8" />
    </>
  ),
  pill: (
    <>
      <path d="M10.5 20.5a4.95 4.95 0 0 1-7-7l6-6a4.95 4.95 0 0 1 7 7z" />
      <path d="m7 10 7 7" />
    </>
  ),
  cart: (
    <>
      <path d="M3 4h2.5l2.2 11h10.8l2-8H6.5" />
      <circle cx="9.5" cy="19" r="1.5" />
      <circle cx="17" cy="19" r="1.5" />
    </>
  ),
  atm: (
    <>
      <rect x="2.5" y="6" width="19" height="12" rx="2" />
      <circle cx="12" cy="12" r="2.5" />
      <path d="M6 12h.01M18 12h.01" />
    </>
  ),
  train: (
    <>
      <rect x="5" y="3" width="14" height="14" rx="3" />
      <path d="M5 11h14M8.5 14h.01M15.5 14h.01M8 17l-2 4m10-4 2 4" />
    </>
  ),
  shield: <path d="M12 3 4.5 6v5.5c0 4.5 3.2 8 7.5 9.5 4.3-1.5 7.5-5 7.5-9.5V6z" />,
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
  back: <path d="m15 5-7 7 7 7" />,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  person: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4.5 20.5a7.5 7.5 0 0 1 15 0" />
    </>
  ),
  grid: (
    <path d="M4.5 4.5h3v3h-3zM10.5 4.5h3v3h-3zM16.5 4.5h3v3h-3zM4.5 10.5h3v3h-3zM10.5 10.5h3v3h-3zM16.5 10.5h3v3h-3zM4.5 16.5h3v3h-3zM10.5 16.5h3v3h-3zM16.5 16.5h3v3h-3z" />
  ),
  external: (
    <>
      <path d="M14 4h6v6M20 4l-9 9" />
      <path d="M18 13.5V19a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 4 19V7.5A1.5 1.5 0 0 1 5.5 6H11" />
    </>
  ),
  pause: <path d="M7.5 5.5H10v13H7.5zM14 5.5h2.5v13H14z" fill="currentColor" />,
  play: <path d="M8 5.5v13l10-6.5z" fill="currentColor" />,
  star: (
    <path
      d="m12 3.2 2.65 5.37 5.93.86-4.29 4.18 1.01 5.9L12 16.72l-5.3 2.79 1.01-5.9-4.29-4.18 5.93-.86z"
      fill="currentColor"
      stroke="none"
    />
  ),
  instagram: (
    <>
      <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.25" cy="6.75" r="1" fill="currentColor" stroke="none" />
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

/** Official four-colour Google "G" mark. */
export function GoogleLogo({ className }: { className?: string }) {
  return (
    <svg className={className} width="22" height="22" viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <path
        fill="#EA4335"
        d="M24 9.5c3.5 0 6.6 1.2 9 3.5l6.7-6.7C35.6 2.4 30.2 0 24 0 14.6 0 6.6 5.4 2.7 13.3l7.8 6c1.9-5.6 7.2-9.8 13.5-9.8Z"
      />
      <path
        fill="#4285F4"
        d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.5 5.8c4.4-4 6.8-10 6.8-17.2Z"
      />
      <path
        fill="#FBBC05"
        d="M10.5 28.7A14.5 14.5 0 0 1 9.5 24c0-1.6.3-3.2.8-4.7l-7.8-6A24 24 0 0 0 0 24c0 3.9.9 7.5 2.6 10.7l7.9-6Z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.8 2.3-8.4 2.3-6.3 0-11.6-4.2-13.5-9.9l-7.9 6C6.6 42.6 14.6 48 24 48Z"
      />
    </svg>
  );
}

/** Full-colour Instagram gradient glyph. */
export function InstagramLogo({ className }: { className?: string }) {
  return (
    <svg className={className} width="40" height="40" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id="stay-ig-grad" cx="30%" cy="107%" r="140%">
          <stop offset="0" stopColor="#FED576" />
          <stop offset=".26" stopColor="#F47133" />
          <stop offset=".61" stopColor="#BC3081" />
          <stop offset="1" stopColor="#4C63D2" />
        </radialGradient>
      </defs>
      <rect width="24" height="24" rx="6.5" fill="url(#stay-ig-grad)" />
      <rect x="5" y="5" width="14" height="14" rx="4.2" fill="none" stroke="#fff" strokeWidth="1.7" />
      <circle cx="12" cy="12" r="3.3" fill="none" stroke="#fff" strokeWidth="1.7" />
      <circle cx="16.4" cy="7.6" r="1" fill="#fff" />
    </svg>
  );
}
