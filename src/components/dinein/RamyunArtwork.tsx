'use client';
import type { ReactNode } from 'react';
import { defaultArtForKind, type RamyunArt, type RamyunGlyph, type RamyunVisualKind } from '@/lib/ramyunCatalog';

/** Indian dietary mark: green dot for veg, red triangle for non-veg. */
export function RamyunVegMark({ veg }: { veg: boolean | null | undefined }) {
  if (veg === null || veg === undefined) return null;
  const color = veg ? '#2E7D32' : '#C62828';
  return (
    <span
      role="img"
      aria-label={veg ? 'Vegetarian' : 'Non-vegetarian'}
      style={{
        width: 15,
        height: 15,
        flex: 'none',
        border: `1.5px solid ${color}`,
        borderRadius: 3.5,
        background: '#FFFFFF',
        display: 'inline-grid',
        placeItems: 'center',
      }}
    >
      {veg ? (
        <span style={{ width: 6.5, height: 6.5, borderRadius: '50%', background: color }} />
      ) : (
        <svg width="8" height="8" viewBox="0 0 8 8" aria-hidden="true">
          <path d="M4 .6 7.5 7.2H.5z" fill={color} />
        </svg>
      )}
    </span>
  );
}

const HEAT_LABELS = ['No heat', 'Mild', 'Medium', 'Hot', 'Very hot', 'Extreme'];
export const heatLabel = (spice: number) => HEAT_LABELS[Math.max(0, Math.min(5, Math.round(spice)))];

export const FLAME = 'M6.3 1.2C7.4 3.4 9.8 4.8 9.8 8.2a3.8 3.8 0 1 1-7.6 0c0-1.6.7-3.1 1.8-4.2.2 1.2.9 1.8 1.4 1.9-.3-1.6.1-3.3.9-4.7Z';

/** 0–5 heat scale. Callers leave it off drinks and desserts, where heat means nothing. */
export function SpiceMeter({ spice, compact = false }: { spice: number; compact?: boolean }) {
  const label = heatLabel(spice);
  const none = spice <= 0;
  const fierce = spice >= 4;
  return (
    <span
      role="img"
      aria-label={none ? 'No heat' : `Heat ${spice} of 5: ${label}`}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 5,
        fontSize: 11,
        fontWeight: 700,
        lineHeight: 1,
        whiteSpace: 'nowrap',
        color: none ? '#3F6B50' : fierce ? '#B91C1C' : '#C2410C',
        background: none ? '#E8F3EC' : fierce ? '#FEE2E2' : '#FFEDD5',
        padding: compact ? '4px 8px' : '5px 10px',
        borderRadius: 999,
      }}
    >
      {!none && (
        <span style={{ display: 'inline-flex', gap: 1.5 }} aria-hidden="true">
          {[1, 2, 3, 4, 5].map((n) => (
            <svg
              key={n}
              width={compact ? 8.5 : 10}
              height={compact ? 10 : 12}
              viewBox="0 0 12 14"
              fill={n <= spice ? 'currentColor' : 'none'}
              stroke="currentColor"
              strokeWidth="1.4"
              style={{ opacity: n <= spice ? 1 : 0.3 }}
            >
              <path d={FLAME} />
            </svg>
          ))}
        </span>
      )}
      <span aria-hidden="true">{label}</span>
    </span>
  );
}

const LINE = '#2A1C16';
const CREAM = '#FFF7EA';
const BOWL_RED = '#D83A1E';
const NOODLE = '#E5A642';

type GlyphProps = { tint: string; detail?: string; spice: number };

function Gloss({ d, w = 2 }: { d: string; w?: number }) {
  return <path d={d} stroke="#fff" strokeOpacity=".42" strokeWidth={w} />;
}

/** Each glyph draws in a 48×48 box with a dark sticker outline, so the whole menu reads as one set. */
const GLYPHS: Record<RamyunGlyph, (p: GlyphProps) => ReactNode> = {
  bowl: ({ tint, detail }) => (
    <>
      <path d="M17 11.5c0-2.2 1.8-3 1.8-5M24 10.5c0-2.2 1.8-3 1.8-5M31 11.5c0-2.2 1.8-3 1.8-5" stroke={tint} strokeOpacity=".7" strokeWidth="2" />
      <ellipse cx="24" cy="23.4" rx="15.6" ry="3.7" fill={detail === 'tteok' ? '#E8633A' : '#FFE6BF'} stroke={LINE} strokeWidth="1.5" />
      {detail !== 'tteok' && <path d="M13.5 23c1.8-1.3 3.3 1.2 5.2 0s3.3 1.2 5.2 0 3.3 1.2 5.2 0 3.3 1.2 5.2 0" stroke={NOODLE} strokeWidth="1.4" />}
      {detail === 'veg' && (
        <>
          <path d="M14.6 22.4c1.5-2.8 4.6-3.2 6.2-2-1.4 2.2-4.1 3-6.2 2Z" fill="#3FA34D" stroke={LINE} strokeWidth=".9" />
          <path d="M31.8 22.6c-.6-2.6 1.2-4.6 3.6-4.6.4 2.4-1.2 4.4-3.6 4.6Z" fill="#62B35A" stroke={LINE} strokeWidth=".9" />
          <circle cx="24.6" cy="21.6" r="1.25" fill="#F4C430" stroke={LINE} strokeWidth=".6" />
          <circle cx="27.6" cy="22.6" r="1.25" fill="#F4C430" stroke={LINE} strokeWidth=".6" />
        </>
      )}
      {detail === 'egg' && (
        <>
          <ellipse cx="18.2" cy="21.4" rx="3.9" ry="2.8" fill="#FFFDF5" stroke={LINE} strokeWidth="1" />
          <circle cx="18.2" cy="21.4" r="1.5" fill="#F5A524" />
          <path d="M24.6 19.6h6.6l-.9 2.6h-5.1z" fill="#B5643C" stroke={LINE} strokeWidth=".9" />
          <path d="M32.5 21.8h3.6" stroke="#3FA34D" strokeWidth="1.6" />
        </>
      )}
      {detail === 'tteok' && (
        <>
          <rect x="13.6" y="20.4" width="6" height="2.8" rx="1.4" fill={CREAM} stroke={LINE} strokeWidth=".9" />
          <rect x="21.2" y="19.2" width="6" height="2.8" rx="1.4" fill={CREAM} stroke={LINE} strokeWidth=".9" />
          <rect x="28.6" y="20.6" width="6" height="2.8" rx="1.4" fill={CREAM} stroke={LINE} strokeWidth=".9" />
        </>
      )}
      {(!detail || detail === 'plain') && <path d="M20 20.6h.01M27 21.2h.01M31 20.4h.01" stroke="#3FA34D" strokeWidth="1.8" />}
      <path d="M28.5 21.8 41 13.2M31 22.4l11.4-6.4" stroke={LINE} strokeWidth="1.8" />
      <path d="M8.2 24h31.6c0 8.8-7 15.2-15.8 15.2S8.2 32.8 8.2 24Z" fill={BOWL_RED} stroke={LINE} strokeWidth="1.6" />
      <Gloss d="M12.6 28.6c2.8 2.4 6.6 3.6 11.4 3.6" w={1.7} />
      <path d="M17.6 38.4h12.8l-1.3 3.2H18.9z" fill={LINE} />
    </>
  ),
  pack: ({ tint, detail, spice }) => (
    <>
      <path d="M9.5 11.6 11.4 9h25.2l1.9 2.6v24.8L36.6 39H11.4l-1.9-2.6z" fill={tint} stroke={LINE} strokeWidth="1.6" />
      <path d="M10.4 13.2h27.2M10.4 34.8h27.2" stroke={LINE} strokeOpacity=".35" strokeWidth="1" strokeDasharray="1.6 1.6" />
      <Gloss d="M13.4 16.6v14.6" w={2.2} />
      <rect x="15.4" y="16" width="17.2" height="11.6" rx="5.8" fill={CREAM} stroke={LINE} strokeWidth="1.3" />
      <path d="M18.4 21.8c1.4-1.3 2.8-1.3 4.2 0s2.8 1.3 4.2 0 2.4-1.1 3.4-.6" stroke={NOODLE} strokeWidth="1.5" />
      {detail ? (
        <text x="24" y="34.1" textAnchor="middle" fontSize="6.4" fontWeight="900" fill={CREAM} fontFamily="system-ui, sans-serif" letterSpacing=".3">
          {detail}
        </text>
      ) : (
        spice >= 3 && (
          <g transform="translate(20.4 28.2) scale(.62)">
            <path d={FLAME} fill={CREAM} stroke={LINE} strokeWidth="1.6" />
          </g>
        )
      )}
    </>
  ),
  corndog: ({ tint }) => (
    <>
      <path d="M24 34v8.4" stroke="#9A6A36" strokeWidth="2.8" />
      <rect x="16.5" y="6.6" width="15" height="28" rx="7.5" fill={tint} stroke={LINE} strokeWidth="1.6" />
      <path d="M18.6 14.6l2.3 1.9 2.3-1.9 2.3 1.9 2.3-1.9 1.7 1.4" stroke="#D83A1E" strokeWidth="1.8" />
      <path d="M18.6 21.6l2.3 1.9 2.3-1.9 2.3 1.9 2.3-1.9 1.7 1.4" stroke="#F4C430" strokeWidth="1.8" />
      <path d="M21.4 28.2h.01M26.4 29.6h.01M24 26.8h.01" stroke={CREAM} strokeWidth="1.6" />
      <Gloss d="M19.6 10.6v4" />
    </>
  ),
  chicken: ({ tint }) => (
    <>
      <path d="M28.6 28.6l7.6 7.6" stroke={LINE} strokeWidth="6.2" />
      <path d="M28.6 28.6l7.6 7.6" stroke={CREAM} strokeWidth="3.4" />
      <circle cx="38.8" cy="36" r="2.7" fill={CREAM} stroke={LINE} strokeWidth="1.4" />
      <circle cx="36" cy="38.8" r="2.7" fill={CREAM} stroke={LINE} strokeWidth="1.4" />
      <path d="M36.9 37.9 37.9 36.9" stroke={CREAM} strokeWidth="2.6" />
      <path d="M10.4 19.6C10.4 12.7 15.6 8 21.7 8 28.7 8 34 13.4 34 20.4c0 4.4-2.2 7.2-4.6 9.2l-1.8 1.6c-1.4 1.2-3.4 1.3-4.8.3-8.2-4.2-12.4-6.6-12.4-11.9Z" fill={tint} stroke={LINE} strokeWidth="1.6" />
      <Gloss d="M15 15.4c1.6-2.6 4.2-3.8 7-3.6" w={2.2} />
      <path d="M19.4 20.4l1.4-.8M24.6 17.4l1.4-.8M22.4 24.4l1.4-.8M27.8 22.2l1.4-.8M16.8 24.6l1.4-.8" stroke={CREAM} strokeWidth="1.3" />
    </>
  ),
  // A momo: a round pouch, pleats gathered into a knot on top, pan-fried golden underneath.
  dumpling: ({ tint }) => (
    <>
      <path d="M35.4 7.6c1.7 1.3 2.1 3.2 1.1 5.1M39.6 9.8c1 1.1 1.1 2.5.4 3.8" stroke="#C8B7A0" strokeWidth="1.5" />
      <path d="M21.8 12.4c0-1.3 1-2.3 2.2-2.3s2.2 1 2.2 2.3c0 2.2 3.4 3.8 7 6.6 3.6 2.8 5.8 6.4 5.8 10.6 0 3.6-2.9 6.4-6.4 6.4H15.4C11.9 36 9 33.2 9 29.6c0-4.2 2.2-7.8 5.8-10.6 3.6-2.8 7-4.4 7-6.6Z" fill="#FBEFD9" stroke={LINE} strokeWidth="1.6" />
      <path d="M9.3 31.4h29.4c-.6 2.6-3 4.6-6.1 4.6H15.4c-3.1 0-5.5-2-6.1-4.6Z" fill={tint} stroke={LINE} strokeWidth="1.4" />
      <path d="M22.6 13.4c-1.6 2.6-4 4.6-6.6 6.4M23.4 13.8c-.8 2.8-2.2 5.2-3.6 7.6M24.6 13.8c.8 2.8 2.2 5.2 3.6 7.6M25.4 13.4c1.6 2.6 4 4.6 6.6 6.4" stroke={LINE} strokeOpacity=".5" strokeWidth="1.2" />
      <Gloss d="M13.4 27.4c.4-2.6 1.6-4.8 3.6-6.6" />
    </>
  ),
  roll: ({ tint }) => (
    <>
      <g transform="rotate(-30 24 24)">
        <rect x="6.4" y="12.4" width="34" height="8.6" rx="4.3" fill={tint} stroke={LINE} strokeWidth="1.6" />
        <ellipse cx="10.9" cy="16.7" rx="2.5" ry="3.3" fill="#FFF1D6" stroke={LINE} strokeWidth="1.2" />
        <path d="M17 14.6v4.2M23.4 14.6v4.2M29.8 14.6v4.2" stroke={LINE} strokeOpacity=".3" strokeWidth="1.1" />
      </g>
      <g transform="rotate(-30 24 24)">
        <rect x="9" y="25.4" width="34" height="8.6" rx="4.3" fill={tint} stroke={LINE} strokeWidth="1.6" />
        <ellipse cx="13.5" cy="29.7" rx="2.5" ry="3.3" fill="#FFF1D6" stroke={LINE} strokeWidth="1.2" />
        <path d="M19.6 27.6v4.2M26 27.6v4.2M32.4 27.6v4.2" stroke={LINE} strokeOpacity=".3" strokeWidth="1.1" />
      </g>
    </>
  ),
  popcorn: ({ tint }) => (
    <>
      {[
        [17.2, 15.6, 5],
        [24, 12.4, 5.4],
        [30.8, 15.6, 5],
        [20.6, 18.6, 4.6],
        [27.4, 18.6, 4.6],
      ].map(([cx, cy, r]) => (
        <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={r} fill="#FFF6E2" stroke={LINE} strokeWidth="1.4" />
      ))}
      <path d="M11.8 19.6h24.4l-3 20.6H14.8z" fill={tint} stroke={LINE} strokeWidth="1.6" />
      <path d="M17.6 19.6h4.2l-.5 20.6h-2.9zM26.2 19.6h4.2l-1.8 20.6h-2.9z" fill="#FFFDF9" />
      <path d="M11.8 19.6h24.4l-3 20.6H14.8z" stroke={LINE} strokeWidth="1.6" />
    </>
  ),
  snackbag: ({ tint }) => (
    <>
      <path d="M11.4 9h25.2l1.6 2.8V36.2L36.6 39H11.4l-1.6-2.8V11.8z" fill={tint} stroke={LINE} strokeWidth="1.6" />
      <path d="M10.6 12.8h26.8M10.6 35.2h26.8" stroke={LINE} strokeOpacity=".35" strokeWidth="1" strokeDasharray="1.6 1.6" />
      <Gloss d="M14.2 16v14" w={2.2} />
      <circle cx="24" cy="24" r="8.6" fill="#FFF3D1" stroke={LINE} strokeWidth="1.2" />
      <g transform="rotate(35 24 24)">
        <ellipse cx="24" cy="22.6" rx="3.5" ry="6.6" fill="#F4C430" stroke={LINE} strokeWidth="1.1" />
        <path d="M22.2 18.6h3.6M21.2 21.4h5.6M21 24.2h6M21.6 27h4.8" stroke="#B9800F" strokeWidth=".9" />
        <path d="M24 31.4c-3.2-.6-5.1-2.9-5.3-5.9 1.9 1.3 3.6 3.2 5.3 5.9Zm0 0c3.2-.6 5.1-2.9 5.3-5.9-1.9 1.3-3.6 3.2-5.3 5.9Z" fill="#5DAA4A" stroke={LINE} strokeWidth=".9" />
      </g>
    </>
  ),
  can: ({ tint }) => (
    <>
      <rect x="13.6" y="8.8" width="20.8" height="31.4" rx="3.8" fill={tint} stroke={LINE} strokeWidth="1.6" />
      <rect x="13.6" y="8.8" width="20.8" height="3.6" rx="1.8" fill="#E7E1D7" stroke={LINE} strokeWidth="1.2" />
      <path d="M21.4 7.2h5.2" stroke={LINE} strokeWidth="1.8" />
      <path d="M14.2 36.2h19.6" stroke={LINE} strokeOpacity=".35" strokeWidth="1" />
      <circle cx="24" cy="24.4" r="6.4" fill="#FFFDF7" fillOpacity=".95" stroke={LINE} strokeWidth="1.1" />
      <circle cx="24" cy="24.4" r="2.7" fill={tint} />
      <Gloss d="M17.4 15.4v17" w={2.4} />
    </>
  ),
  bottle: ({ tint }) => (
    <>
      <rect x="20.4" y="5.4" width="7.2" height="3.4" rx="1.1" fill={LINE} />
      <path d="M21 8.6h6v3.6c3 1.4 5 4.2 5 7.6V37c0 1.6-1.3 2.9-2.9 2.9H18.9C17.3 39.9 16 38.6 16 37V19.8c0-3.4 2-6.2 5-7.6z" fill={tint} stroke={LINE} strokeWidth="1.6" />
      <rect x="16.6" y="23" width="14.8" height="8.4" fill="#FFFDF7" fillOpacity=".92" />
      <path d="M16.6 23h14.8M16.6 31.4h14.8" stroke={LINE} strokeOpacity=".4" strokeWidth="1" />
      <Gloss d="M19.4 16.6v4.4" w={2.2} />
    </>
  ),
  milk: ({ tint }) => (
    <>
      <rect x="18" y="6.6" width="12" height="3.6" rx="1.3" fill="#ECE5D5" stroke={LINE} strokeWidth="1.2" />
      <path d="M19 10.2h10v3.4c4.2 2 7 5.6 7 10.6v10.4c0 3-2.4 5.4-5.4 5.4H17.4c-3 0-5.4-2.4-5.4-5.4V24.2c0-5 2.8-8.6 7-10.6z" fill={tint} stroke={LINE} strokeWidth="1.6" />
      <path d="M12.6 27.2h22.8" stroke={LINE} strokeOpacity=".22" strokeWidth="1" />
      <path d="M19.6 31.6c3 2.4 7 2.2 9.4-.8" stroke="#8A6512" strokeWidth="1.9" />
      <Gloss d="M16.4 20.6v8.6" w={2.4} />
    </>
  ),
  cup: ({ tint }) => (
    <>
      <path d="M18.4 11.2c0-2 1.6-2.8 1.6-4.6M25.6 11.2c0-2 1.6-2.8 1.6-4.6" stroke={tint} strokeOpacity=".6" strokeWidth="1.8" />
      <path d="M33 20.2h2.4a4.5 4.5 0 0 1 0 9H32.2" stroke={LINE} strokeWidth="1.7" />
      <path d="M11 16.4h22v13.4c0 5.8-4.7 10.4-10.4 10.4h-1.2C15.7 40.2 11 35.6 11 29.8z" fill="#FFFDF7" stroke={LINE} strokeWidth="1.6" />
      <ellipse cx="22" cy="16.6" rx="10.6" ry="2.3" fill={tint} stroke={LINE} strokeWidth="1.2" />
      <path d="M11.6 26.4h20.8" stroke={tint} strokeWidth="3" />
      <Gloss d="M14.6 21v3" />
    </>
  ),
  iced: ({ tint }) => (
    <>
      <path d="M27.6 4.6 25 13.8" stroke={LINE} strokeWidth="2.2" />
      <path d="M12.6 15.2h22.8l-2.4 24.2c-.2 1.5-1.4 2.6-2.9 2.6H17.9c-1.5 0-2.7-1.1-2.9-2.6z" fill={tint} stroke={LINE} strokeWidth="1.6" />
      <rect x="16.6" y="18.4" width="6.4" height="6.4" rx="1.5" fill="#fff" fillOpacity=".78" stroke={LINE} strokeOpacity=".35" strokeWidth=".8" transform="rotate(-12 19.8 21.6)" />
      <rect x="24.4" y="20.2" width="6.4" height="6.4" rx="1.5" fill="#fff" fillOpacity=".72" stroke={LINE} strokeOpacity=".35" strokeWidth=".8" transform="rotate(10 27.6 23.4)" />
      <path d="M16.4 31.2c2.6 1.5 5.2 1.5 7.6 0s5-1.5 7.6 0" stroke="#F6E7D4" strokeWidth="1.7" />
      <path d="M11.4 15.2h25.2" stroke={LINE} strokeWidth="2.2" />
    </>
  ),
  popsicle: ({ tint }) => (
    <>
      <path d="M24 33.6v8.6" stroke="#B07D44" strokeWidth="3" />
      <rect x="15.6" y="7" width="16.8" height="27.2" rx="7" fill={tint} stroke={LINE} strokeWidth="1.6" />
      <Gloss d="M20 12.2v14.4" w={2.4} />
      <path d="M27.4 13.6v10" stroke={LINE} strokeOpacity=".18" strokeWidth="1.4" />
    </>
  ),
};

/**
 * Drawn tile for a menu item. Omega has no dish photos for this cafe, so each item gets an
 * illustration instead of a generic placeholder: packs and cans in the colour of the real one on
 * the shelf, bowls by topping, snacks by shape. Pass `art` from the catalog, or just a `kind`.
 */
export function RamyunDishArt({
  art,
  kind = 'bowl',
  spice = 0,
  size = 64,
}: {
  art?: RamyunArt;
  kind?: RamyunVisualKind;
  spice?: number;
  size?: number;
}) {
  const { glyph, tint, detail } = art ?? defaultArtForKind(kind);
  const draw = GLYPHS[glyph] ?? GLYPHS.bowl;
  return (
    <div
      aria-hidden="true"
      style={{
        width: size,
        height: size,
        flex: 'none',
        borderRadius: size >= 90 ? 24 : size >= 56 ? 17 : 13,
        background: `radial-gradient(125% 100% at 28% 16%, #FFFFFF 0%, color-mix(in srgb, ${tint} 17%, #F8FAFC) 72%)`,
        boxShadow: `inset 0 0 0 1px color-mix(in srgb, ${tint} 24%, transparent)`,
        display: 'grid',
        placeItems: 'center',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      <svg
        width={size * 0.76}
        height={size * 0.76}
        viewBox="0 0 48 48"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {draw({ tint, detail, spice })}
      </svg>
    </div>
  );
}
