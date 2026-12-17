'use client';
/**
 * Interactive mockup & storefront showcase for every current cafe on Grabbit,
 * spotlighting the re-enhanced ramyun.letsgrabbit.com (Ramyun House) redesign
 * and providing full menu, offers, and reviews browsing for every cafe outlet.
 */
import { useMemo, useState } from 'react';
import Link from 'next/link';
import { MS } from '@/components/gb/kit';
import { inr } from '@/components/gb/format';
import { offerHeadline } from '@/components/gb/offers';
import { menuImageSrc } from '@/lib/menu-image';
import {
  MOCK_BRAND_SHOWCASES,
  getMockBrandItems,
  getMockOffers,
  getMockReviews,
  type MockBrandShowcase,
} from '@/lib/mockCafes';
import { MOCK_OMEGA_RAMYUN, enrichRamyunItem } from '@/lib/ramyunCatalog';
import { RamyunDishArt, RamyunVegMark, SpiceMeter } from '@/components/dinein/RamyunArtwork';

interface PreviewItem {
  id: number | string;
  name: string;
  price: number;
  veg?: boolean | null;
  imageUrl?: string | null;
  categoryLabel: string;
  spice?: number;
  note?: string | null;
  kind?: 'bowl' | 'instant' | 'snack' | 'drink' | 'dessert';
  bestseller?: boolean;
}

function allItemsFor(brand: MockBrandShowcase, outletSlug: string): PreviewItem[] {
  if (brand.key === 'the-ramyun-house') {
    return MOCK_OMEGA_RAMYUN.groups.flatMap((g) =>
      g.items.map((it) => {
        const meta = enrichRamyunItem(it.name, g.name);
        return {
          id: `${g.name}-${it.name}`,
          name: it.name,
          price: it.price,
          veg: it.veg,
          categoryLabel: g.name,
          spice: meta.spice,
          note: meta.note,
          kind: meta.kind,
          bestseller: it.bestseller || meta.featured,
        };
      }),
    );
  }

  const raw = getMockBrandItems(outletSlug);
  return raw
    .filter((item) => item.is_available && item.category !== 'addons')
    .map((item) => ({
      id: item.id,
      name: item.name,
      price: item.price,
      veg: item.is_veg,
      imageUrl: item.image_url,
      categoryLabel: item.subcategory_name || item.category,
      note: item.description,
      bestseller: item.is_bestseller,
    }));
}

export default function MockupGallery() {
  const [selectedKey, setSelectedKey] = useState<string>('the-ramyun-house');
  const [selectedOutletIdx, setSelectedOutletIdx] = useState<number>(0);
  const [menuQuery, setMenuQuery] = useState<string>('');
  const [activeSubcat, setActiveSubcat] = useState<string>('All');

  const selectedBrand = useMemo(
    () => MOCK_BRAND_SHOWCASES.find((b) => b.key === selectedKey) ?? MOCK_BRAND_SHOWCASES[0],
    [selectedKey],
  );
  const activeOutlet = selectedBrand.outlets[selectedOutletIdx] ?? selectedBrand.outlets[0];
  const allItems = useMemo(
    () => allItemsFor(selectedBrand, activeOutlet.slug),
    [selectedBrand, activeOutlet.slug],
  );
  const activeOffers = useMemo(
    () => (selectedBrand.browseOnly ? [] : getMockOffers(activeOutlet.slug)),
    [selectedBrand.browseOnly, activeOutlet.slug],
  );
  const activeReviews = useMemo(
    () => (selectedBrand.browseOnly ? { avg_rating: null, review_count: 0, reviews: [] } : getMockReviews(activeOutlet.slug)),
    [selectedBrand.browseOnly, activeOutlet.slug],
  );

  const subcats = useMemo(() => {
    const unique = Array.from(new Set(allItems.map((i) => i.categoryLabel)));
    return ['All', ...unique];
  }, [allItems]);

  const filteredItems = useMemo(() => {
    const q = menuQuery.trim().toLowerCase();
    return allItems.filter((it) => {
      if (activeSubcat !== 'All' && it.categoryLabel !== activeSubcat) return false;
      if (q && !`${it.name} ${it.categoryLabel} ${it.note ?? ''}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [allItems, activeSubcat, menuQuery]);

  const selectBrand = (key: string) => {
    setSelectedKey(key);
    setSelectedOutletIdx(0);
    setActiveSubcat('All');
    setMenuQuery('');
  };

  const selectOutlet = (idx: number) => {
    setSelectedOutletIdx(idx);
    setActiveSubcat('All');
    setMenuQuery('');
  };

  const totalOutlets = MOCK_BRAND_SHOWCASES.reduce((acc, b) => acc + b.outlets.length, 0);

  return (
    <div className="gb-app" style={{ minHeight: '100dvh', background: '#F6F7FB', color: '#0F172A' }}>
      {/* Top Bar */}
      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 30,
          background: 'rgba(246, 247, 251, 0.92)',
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)',
          borderBottom: '1px solid #E2E8F0',
        }}
      >
        <div
          style={{
            maxWidth: 1200,
            margin: '0 auto',
            padding: '14px 20px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <Link href="/home" style={{ display: 'inline-flex', alignItems: 'center' }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/new-logo.svg" alt="Grabbit" style={{ height: 34, width: 'auto' }} />
            </Link>
            <span
              style={{
                fontSize: 11.5,
                fontWeight: 800,
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                background: '#E6F0FF',
                color: '#0055D4',
                padding: '4px 10px',
                borderRadius: 999,
              }}
            >
              Cafe Mockups · {MOCK_BRAND_SHOWCASES.length} Brands / {totalOutlets} Outlets
            </span>
          </div>

          <nav style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <Link href="/home" className="mk-nav-link">
              <MS name="home" size={17} />
              <span>App Home</span>
            </Link>
            <Link href="/explore" className="mk-nav-link">
              <MS name="explore" size={17} />
              <span>Explore</span>
            </Link>
            <Link href="/cafes" className="mk-nav-link">
              <MS name="storefront" size={17} />
              <span>Cafés Directory</span>
            </Link>
            <Link
              href="/the-ramyun-house"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '8px 14px',
                borderRadius: 999,
                background: '#D83A1E',
                color: '#fff',
                fontSize: 13,
                fontWeight: 800,
                textDecoration: 'none',
              }}
            >
              <MS name="local_fire_department" size={17} color="#fff" />
              <span>Open ramyun.letsgrabbit.com</span>
            </Link>
          </nav>
        </div>
      </header>

      <main style={{ maxWidth: 1200, margin: '0 auto', padding: '26px 20px 64px', display: 'grid', gap: 28 }}>
        {/* Spotlight Hero: Ramyun House Re-Enhancement */}
        <section
          aria-label="Ramyun House highlight"
          style={{
            borderRadius: 28,
            overflow: 'hidden',
            background: 'linear-gradient(135deg, #191412 0%, #3F150E 58%, #B92B14 115%)',
            color: '#FAF4EC',
            padding: '28px',
            display: 'grid',
            gap: 24,
            boxShadow: '0 24px 54px -26px rgba(25,20,18,0.65)',
          }}
          className="mk-spotlight"
        >
          <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 18 }}>
            <div>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '5px 12px',
                  borderRadius: 999,
                  background: 'rgba(250,244,236,0.12)',
                  border: '1px solid rgba(250,244,236,0.22)',
                  color: '#F9B8A6',
                  fontSize: 11.5,
                  fontWeight: 800,
                  letterSpacing: '0.1em',
                  textTransform: 'uppercase',
                }}
              >
                Featured Redesign · ramyun.letsgrabbit.com
              </span>
              <h1 style={{ margin: '12px 0 8px', fontSize: 'clamp(28px, 4vw, 42px)', fontWeight: 900, lineHeight: 1.04, letterSpacing: '-0.025em' }}>
                Ramyun House
              </h1>
              <p style={{ margin: 0, fontSize: 15.5, lineHeight: 1.55, color: 'rgba(250,244,236,0.86)', maxWidth: 620 }}>
                Editorial landing and photo menu for Rohini with a warm cream &amp; gochujang palette, curated dish photography across all 44 items, heat indicators, instant filters, and pairing sheets.
              </p>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {['Rice-paper #FAF4EC + Gochujang #D83A1E', '44 Real Omega Items Enriched', '5-Level Spice-O-Meter', 'Custom Dish Art (Zero Generic Cups)'].map((tag) => (
                <span
                  key={tag}
                  style={{
                    fontSize: 12,
                    fontWeight: 700,
                    padding: '6px 11px',
                    borderRadius: 999,
                    background: 'rgba(255,255,255,0.1)',
                    border: '1px solid rgba(255,255,255,0.16)',
                  }}
                >
                  {tag}
                </span>
              ))}
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              <Link
                href="/the-ramyun-house"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '12px 20px',
                  borderRadius: 999,
                  background: '#FAF4EC',
                  color: '#191412',
                  fontSize: 14,
                  fontWeight: 800,
                  textDecoration: 'none',
                }}
              >
                <span>Launch Ramyun House Full Experience</span>
                <MS name="arrow_forward" size={18} color="#191412" />
              </Link>
              <button
                type="button"
                onClick={() => selectBrand('the-ramyun-house')}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '12px 18px',
                  borderRadius: 999,
                  background: 'transparent',
                  border: '1px solid rgba(250,244,236,0.34)',
                  color: '#FAF4EC',
                  fontSize: 14,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                <span>Inspect in Mockup Studio ↓</span>
              </button>
            </div>
          </div>

          <div
            style={{
              background: '#FAF4EC',
              color: '#191412',
              borderRadius: 22,
              padding: 16,
              display: 'grid',
              gap: 10,
              alignSelf: 'center',
              boxShadow: '0 20px 38px rgba(0,0,0,0.38)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/cafes/the-ramyun-house-logo.jpg" alt="Ramyun House" style={{ width: 40, height: 40, borderRadius: '50%', objectFit: 'cover', border: '2px solid #D83A1E' }} />
                <div>
                  <div style={{ fontSize: 14, fontWeight: 900 }}>Ramyun House</div>
                  <div style={{ fontSize: 11.5, color: '#6E625B', fontWeight: 600 }}>라면 하우스 · Rohini Sec 7</div>
                </div>
              </div>
              <span style={{ fontSize: 11, fontWeight: 800, color: '#D83A1E', background: '#FCE4DE', padding: '4px 9px', borderRadius: 999 }}>
                44 Picks
              </span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              {[
                { name: 'Buldak Carbonara', price: 142, kind: 'instant' as const, spice: 2 },
                { name: 'Korean Fried Chicken', price: 449, kind: 'snack' as const, spice: 3 },
                { name: 'Non-Veg Ramen Bowl', price: 329, kind: 'bowl' as const, spice: 3 },
                { name: 'Binggrae Milk', price: 199, kind: 'drink' as const, spice: 0 },
              ].map((card) => (
                <div
                  key={card.name}
                  style={{
                    background: '#FFFDF9',
                    border: '1px solid #EADFD2',
                    borderRadius: 14,
                    padding: 9,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                  }}
                >
                  <RamyunDishArt kind={card.kind} spice={card.spice} size={38} />
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 11.5, fontWeight: 800, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{card.name}</div>
                    <div style={{ fontSize: 11, fontWeight: 700, color: '#D83A1E' }}>{inr(card.price)}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Interactive Mockup Studio */}
        <section aria-label="Interactive cafe mockup studio" style={{ display: 'grid', gap: 18 }}>
          <div>
            <span style={{ fontSize: 11.5, fontWeight: 800, letterSpacing: '0.09em', textTransform: 'uppercase', color: '#0055D4' }}>
              Interactive Mockup Studio
            </span>
            <h2 style={{ margin: '4px 0 0', fontSize: 26, fontWeight: 900, letterSpacing: '-0.02em' }}>
              Browse Every Cafe&apos;s Full Menu, Offers &amp; Outlets
            </h2>
          </div>

          {/* Brand Pill Selector */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {MOCK_BRAND_SHOWCASES.map((b) => {
              const active = b.key === selectedBrand.key;
              return (
                <button
                  key={b.key}
                  type="button"
                  onClick={() => selectBrand(b.key)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '9px 14px',
                    borderRadius: 999,
                    border: `1.5px solid ${active ? b.accent : '#CBD5E1'}`,
                    background: active ? b.accent : '#fff',
                    color: active ? '#fff' : '#0F172A',
                    fontSize: 13.5,
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  <span
                    style={{
                      width: 9,
                      height: 9,
                      borderRadius: '50%',
                      background: active ? '#fff' : b.accent,
                    }}
                  />
                  <span>{b.name}</span>
                  {b.outlets.length > 1 && (
                    <span style={{ fontSize: 11, opacity: 0.85 }}>({b.outlets.length})</span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Two-pane Studio: Brand Details + Live Phone Mockup */}
          <div className="mk-studio-grid">
            {/* Left Info & Outlet Controls */}
            <div
              style={{
                background: '#fff',
                border: '1px solid #E2E8F0',
                borderRadius: 24,
                padding: 22,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: 18,
              }}
            >
              <div style={{ display: 'grid', gap: 14 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                  <div>
                    <div style={{ fontSize: 12, fontWeight: 800, color: selectedBrand.accent, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                      {selectedBrand.areaLabel}
                    </div>
                    <h3 style={{ margin: '2px 0 0', fontSize: 26, fontWeight: 900, letterSpacing: '-0.02em' }}>
                      {selectedBrand.name}
                    </h3>
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    {[selectedBrand.surface, selectedBrand.accentSoft, selectedBrand.accent, selectedBrand.ink].map((hex) => (
                      <span
                        key={hex}
                        title={hex}
                        style={{
                          width: 22,
                          height: 22,
                          borderRadius: '50%',
                          background: hex,
                          border: '1px solid rgba(15,23,42,0.16)',
                        }}
                      />
                    ))}
                  </div>
                </div>

                <p style={{ margin: 0, fontSize: 15, lineHeight: 1.55, color: '#475569' }}>
                  {selectedBrand.tagline}
                </p>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
                  <span
                    style={{
                      fontSize: 12,
                      fontWeight: 800,
                      padding: '5px 10px',
                      borderRadius: 999,
                      background: selectedBrand.accentSoft,
                      color: selectedBrand.ink,
                    }}
                  >
                    {allItems.length} full menu items
                  </span>
                  {selectedBrand.highlights.map((h) => (
                    <span
                      key={h}
                      style={{
                        fontSize: 12,
                        fontWeight: 700,
                        padding: '5px 10px',
                        borderRadius: 999,
                        background: '#F1F5F9',
                        color: '#0F172A',
                      }}
                    >
                      {h}
                    </span>
                  ))}
                  {selectedBrand.customHost && (
                    <span
                      style={{
                        fontSize: 12,
                        fontWeight: 800,
                        padding: '5px 10px',
                        borderRadius: 999,
                        background: '#EEF2FF',
                        color: '#3730A3',
                      }}
                    >
                      {selectedBrand.customHost}
                    </span>
                  )}
                </div>

                {/* Live Offers */}
                {activeOffers.length > 0 && (
                  <div style={{ display: 'grid', gap: 6 }}>
                    <div style={{ fontSize: 11.5, fontWeight: 800, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.07em' }}>
                      Active Offers ({activeOffers.length})
                    </div>
                    {activeOffers.map((o) => (
                      <div
                        key={o.id}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 8,
                          padding: '9px 12px',
                          borderRadius: 12,
                          background: selectedBrand.accentSoft,
                          color: selectedBrand.ink,
                          fontSize: 13,
                          fontWeight: 700,
                        }}
                      >
                        <MS name="local_offer" size={16} fill color={selectedBrand.accent} />
                        <span>{offerHeadline(o)}</span>
                        {o.description && <span style={{ opacity: 0.72, fontWeight: 600 }}>· {o.description}</span>}
                      </div>
                    ))}
                  </div>
                )}

                {/* Reviews Summary */}
                {activeReviews.review_count > 0 && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 700, color: '#334155' }}>
                    <MS name="star" size={17} fill color="#EAB308" />
                    <span>{Number(activeReviews.avg_rating ?? 5).toFixed(1)} rating</span>
                    <span style={{ color: '#64748B', fontWeight: 600 }}>({activeReviews.review_count} verified reviews)</span>
                  </div>
                )}

                {/* Outlet Picker */}
                <div>
                  <div style={{ fontSize: 11.5, fontWeight: 800, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 8 }}>
                    Outlets ({selectedBrand.outlets.length})
                  </div>
                  <div style={{ display: 'grid', gap: 8 }}>
                    {selectedBrand.outlets.map((o, idx) => {
                      const on = idx === selectedOutletIdx;
                      return (
                        <button
                          key={o.slug}
                          type="button"
                          onClick={() => selectOutlet(idx)}
                          style={{
                            textAlign: 'left',
                            padding: '10px 12px',
                            borderRadius: 14,
                            border: `1.5px solid ${on ? selectedBrand.accent : '#E2E8F0'}`,
                            background: on ? selectedBrand.surface : '#F8FAFC',
                            cursor: 'pointer',
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                            <span style={{ fontSize: 14, fontWeight: 800, color: '#0F172A' }}>{o.name}</span>
                            <span style={{ fontSize: 11.5, fontWeight: 700, color: selectedBrand.accent }}>{o.area}</span>
                          </div>
                          <div style={{ fontSize: 12, color: '#64748B', marginTop: 3 }}>{o.address}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                <Link
                  href={`/${activeOutlet.slug}`}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '12px 20px',
                    borderRadius: 999,
                    background: selectedBrand.accent,
                    color: '#fff',
                    fontSize: 14,
                    fontWeight: 800,
                    textDecoration: 'none',
                  }}
                >
                  <span>Open Full Live Storefront (/{activeOutlet.slug})</span>
                  <MS name="open_in_full" size={17} color="#fff" />
                </Link>
              </div>
            </div>

            {/* Right Interactive Phone Preview with Full Scrollable Menu */}
            <div style={{ display: 'flex', justifyContent: 'center' }}>
              <div
                style={{
                  width: '100%',
                  maxWidth: 400,
                  borderRadius: 34,
                  padding: 10,
                  background: '#0F172A',
                  boxShadow: '0 26px 60px -24px rgba(15,23,42,0.55)',
                }}
              >
                <div
                  style={{
                    borderRadius: 26,
                    overflow: 'hidden',
                    background: selectedBrand.surface,
                    color: selectedBrand.ink,
                    height: 600,
                    display: 'flex',
                    flexDirection: 'column',
                  }}
                >
                  {/* Mockup Cover */}
                  <div style={{ position: 'relative', height: 148, flex: 'none', background: selectedBrand.ink }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={selectedBrand.coverUrl}
                      alt={activeOutlet.name}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                    <div
                      style={{
                        position: 'absolute',
                        inset: 0,
                        background: 'linear-gradient(180deg, rgba(0,0,0,0.2) 0%, rgba(0,0,0,0.8) 100%)',
                      }}
                    />
                    <div style={{ position: 'absolute', left: 14, right: 14, bottom: 12, display: 'flex', alignItems: 'center', gap: 10 }}>
                      {selectedBrand.logoUrl && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={selectedBrand.logoUrl}
                          alt=""
                          style={{ width: 42, height: 42, borderRadius: '50%', objectFit: 'cover', background: '#fff', border: '2px solid #fff', flex: 'none' }}
                        />
                      )}
                      <div style={{ minWidth: 0 }}>
                        <div style={{ color: '#fff', fontSize: 16, fontWeight: 900, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {activeOutlet.name}
                        </div>
                        <div style={{ color: 'rgba(255,255,255,0.86)', fontSize: 11.5, fontWeight: 600 }}>
                          {activeOutlet.area} · {selectedBrand.browseOnly ? 'Browse-only dine-in' : 'Pre-order pickup'}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Mockup Search & Subcategories */}
                  <div style={{ padding: '10px 12px 6px', display: 'grid', gap: 8, borderBottom: '1px solid rgba(15,23,42,0.08)', flex: 'none' }}>
                    <label
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                        background: '#fff',
                        border: '1px solid rgba(15,23,42,0.1)',
                        borderRadius: 12,
                        padding: '7px 10px',
                      }}
                    >
                      <MS name="search" size={16} color="#64748B" />
                      <input
                        value={menuQuery}
                        onChange={(e) => setMenuQuery(e.target.value)}
                        placeholder={`Search ${allItems.length} items...`}
                        style={{ flex: 1, minWidth: 0, border: 0, outline: 'none', background: 'transparent', fontSize: 12.5, fontWeight: 600 }}
                      />
                      {menuQuery && (
                        <button type="button" onClick={() => setMenuQuery('')} style={{ border: 0, background: 'none', cursor: 'pointer', padding: 0, display: 'grid' }}>
                          <MS name="close" size={15} color="#64748B" />
                        </button>
                      )}
                    </label>

                    <div className="gb-scroll" style={{ display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 2 }}>
                      {subcats.map((sub) => {
                        const on = sub === activeSubcat;
                        return (
                          <button
                            key={sub}
                            type="button"
                            onClick={() => setActiveSubcat(sub)}
                            style={{
                              flex: 'none',
                              padding: '5px 10px',
                              borderRadius: 999,
                              border: `1px solid ${on ? selectedBrand.accent : 'rgba(15,23,42,0.14)'}`,
                              background: on ? selectedBrand.accent : '#fff',
                              color: on ? '#fff' : selectedBrand.ink,
                              fontSize: 11,
                              fontWeight: 700,
                              cursor: 'pointer',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {sub}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Full Scrollable Menu List */}
                  <div style={{ padding: '10px 12px 14px', overflowY: 'auto', display: 'grid', gap: 8, flex: 1, alignContent: 'start' }}>
                    {filteredItems.map((it) => (
                      <div
                        key={it.id}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 10,
                          background: '#fff',
                          border: '1px solid rgba(15,23,42,0.08)',
                          borderRadius: 14,
                          padding: 9,
                        }}
                      >
                        {selectedBrand.key === 'the-ramyun-house' && it.kind ? (
                          <RamyunDishArt kind={it.kind} spice={it.spice ?? 0} size={44} />
                        ) : (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={menuImageSrc(it.imageUrl, selectedBrand.key)}
                            alt={it.name}
                            loading="lazy"
                            style={{ width: 44, height: 44, borderRadius: 10, objectFit: 'cover', background: '#F1F5F9', flex: 'none' }}
                          />
                        )}
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                            <RamyunVegMark veg={it.veg} />
                            <span style={{ fontSize: 12.5, fontWeight: 800, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {it.name}
                            </span>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 2, flexWrap: 'wrap' }}>
                            <span style={{ fontSize: 10.5, opacity: 0.7 }}>{it.categoryLabel}</span>
                            {it.spice !== undefined && <SpiceMeter spice={it.spice} compact />}
                          </div>
                        </div>
                        <span style={{ fontSize: 13, fontWeight: 900, color: selectedBrand.accent, flex: 'none' }}>
                          {inr(it.price)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* All Current Cafes Overview Grid */}
        <section aria-label="All current cafes grid" style={{ display: 'grid', gap: 16 }}>
          <div>
            <span style={{ fontSize: 11.5, fontWeight: 800, letterSpacing: '0.09em', textTransform: 'uppercase', color: '#0055D4' }}>
              Complete Website Lineup
            </span>
            <h2 style={{ margin: '4px 0 0', fontSize: 24, fontWeight: 900, letterSpacing: '-0.02em' }}>
              All {MOCK_BRAND_SHOWCASES.length} Current Cafe Brands
            </h2>
          </div>

          <div className="mk-all-grid">
            {MOCK_BRAND_SHOWCASES.map((b) => (
              <div
                key={b.key}
                style={{
                  background: '#fff',
                  border: '1px solid #E2E8F0',
                  borderRadius: 22,
                  overflow: 'hidden',
                  display: 'flex',
                  flexDirection: 'column',
                }}
              >
                <div style={{ position: 'relative', height: 150, background: b.ink }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={b.coverUrl} alt={b.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(0,0,0,0.08) 0%, rgba(0,0,0,0.68) 100%)' }} />
                  <span
                    style={{
                      position: 'absolute',
                      top: 12,
                      left: 12,
                      background: 'rgba(255,255,255,0.94)',
                      color: '#0F172A',
                      fontSize: 11,
                      fontWeight: 800,
                      padding: '4px 9px',
                      borderRadius: 999,
                    }}
                  >
                    {b.outlets.length} {b.outlets.length === 1 ? 'Outlet' : 'Outlets'}
                  </span>
                  <div style={{ position: 'absolute', left: 14, right: 14, bottom: 12, color: '#fff' }}>
                    <div style={{ fontSize: 19, fontWeight: 900, lineHeight: 1.1 }}>{b.name}</div>
                    <div style={{ fontSize: 12, opacity: 0.9, marginTop: 2 }}>{b.areaLabel}</div>
                  </div>
                </div>

                <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12, flex: 1 }}>
                  <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.5, color: '#475569' }}>{b.tagline}</p>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {b.highlights.map((h) => (
                      <span
                        key={h}
                        style={{
                          fontSize: 11.5,
                          fontWeight: 700,
                          padding: '4px 9px',
                          borderRadius: 999,
                          background: b.accentSoft,
                          color: b.ink,
                        }}
                      >
                        {h}
                      </span>
                    ))}
                  </div>
                  <div style={{ marginTop: 'auto', paddingTop: 8, display: 'flex', gap: 8 }}>
                    <button
                      type="button"
                      onClick={() => {
                        selectBrand(b.key);
                        window.scrollTo({ top: 360, behavior: 'smooth' });
                      }}
                      style={{
                        flex: 1,
                        padding: '9px 12px',
                        borderRadius: 12,
                        border: '1px solid #CBD5E1',
                        background: '#F8FAFC',
                        color: '#0F172A',
                        fontSize: 12.5,
                        fontWeight: 800,
                        cursor: 'pointer',
                      }}
                    >
                      Preview
                    </button>
                    <Link
                      href={`/${b.outlets[0].slug}`}
                      style={{
                        flex: 1,
                        padding: '9px 12px',
                        borderRadius: 12,
                        background: b.accent,
                        color: '#fff',
                        fontSize: 12.5,
                        fontWeight: 800,
                        textDecoration: 'none',
                        textAlign: 'center',
                      }}
                    >
                      Open Page →
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>

      <style>{`
        .mk-nav-link {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 8px 12px;
          border-radius: 999px;
          background: #fff;
          border: 1px solid #E2E8F0;
          color: #0F172A;
          font-size: 13px;
          font-weight: 700;
          text-decoration: none;
        }
        .mk-spotlight { grid-template-columns: 1fr; }
        .mk-studio-grid { display: grid; grid-template-columns: 1fr; gap: 20px; align-items: start; }
        .mk-all-grid { display: grid; grid-template-columns: 1fr; gap: 16px; }
        @media (min-width: 760px) {
          .mk-all-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        }
        @media (min-width: 960px) {
          .mk-spotlight { grid-template-columns: 1.35fr 1fr; padding: 34px; }
          .mk-studio-grid { grid-template-columns: 1.15fr 0.85fr; }
        }
        @media (min-width: 1120px) {
          .mk-all-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
        }
      `}</style>
    </div>
  );
}
