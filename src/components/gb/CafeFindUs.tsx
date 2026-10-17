import Image from 'next/image';
import type { FindUs } from '@/lib/cafeSkin';

/**
 * Address, hours, phone and directions, closing out a cafe's page. The negative bottom
 * margin cancels the page's own bottom padding (kept for the floating cart bar) so the
 * dark block runs to the end of the page instead of leaving a pale strip under it. Its
 * own bottom padding is then only what the floating cart bar needs (about 80px with no cart, to clear the Categories pill).
 */
export function CafeFindUs({ info, hours, pageBottomPad }: { info: FindUs; hours: string | null; pageBottomPad: number }) {
  const maps = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(info.mapsQuery)}`;
  const ink = '#FAF7F2';
  return (
    <section aria-label="Find us" style={{ background: 'var(--gb-gold)', color: ink, marginTop: 36, marginBottom: -pageBottomPad }}>
      <div style={{ position: 'relative', width: '100%', aspectRatio: '4 / 4.7' }}>
        <Image src={info.photo} alt="" fill sizes="(max-width: 480px) 100vw, 480px" style={{ objectFit: 'cover', objectPosition: 'center 20%' }} />
      </div>
      <div style={{ padding: '26px 20px 8px' }}>
        <h2 className="gb-serif" style={{ fontSize: 30, lineHeight: 1, margin: 0, color: ink }}>{info.area}</h2>
        <address style={{ fontStyle: 'normal', marginTop: 12, fontSize: 15, lineHeight: 1.55, color: 'rgba(250,247,242,.8)' }}>{info.address}</address>
        <dl style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1, margin: '18px 0 0', borderRadius: 14, overflow: 'hidden', background: 'rgba(250,247,242,.12)' }}>
          <div style={{ background: 'var(--gb-gold)', padding: '13px 14px' }}>
            <dt style={{ fontSize: 12, color: 'rgba(250,247,242,.6)' }}>Hours today</dt>
            <dd style={{ margin: 0, fontSize: 15, fontWeight: 800 }}>{hours ?? 'See the menu above'}</dd>
          </div>
          <div style={{ background: 'var(--gb-gold)', padding: '13px 14px' }}>
            <dt style={{ fontSize: 12, color: 'rgba(250,247,242,.6)' }}>Phone</dt>
            <dd style={{ margin: 0, fontSize: 15, fontWeight: 800 }}><a href={`tel:${info.phone}`} style={{ color: ink }}>{info.phoneDisplay}</a></dd>
          </div>
        </dl>
        <ul style={{ display: 'flex', flexWrap: 'wrap', gap: 7, listStyle: 'none', padding: 0, margin: '16px 0 0' }}>
          {info.amenities.map(a => (
            <li key={a} style={{ padding: '7px 12px', borderRadius: 999, border: '1px solid rgba(250,247,242,.22)', fontSize: 13 }}>{a}</li>
          ))}
        </ul>
        <a href={maps} target="_blank" rel="noopener noreferrer" className="gb-press"
          style={{ display: 'flex', justifyContent: 'center', marginTop: 20, padding: 15, borderRadius: 14, background: 'var(--gb-peach)', color: '#15291B', fontSize: 16, fontWeight: 800 }}>
          Get directions
        </a>
        <p style={{ margin: '16px 0 0', fontSize: 12, color: 'rgba(250,247,242,.5)' }}>FSSAI {info.fssai}</p>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: `18px 20px ${pageBottomPad - 16}px`, fontSize: 12, color: 'rgba(250,247,242,.5)' }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={info.logo} alt="" width={22} height={22} />
        <span>Ordering by Grabit. Menu and photography by The Naked Bowl.</span>
      </div>
    </section>
  );
}
