'use client';

import { useState, useMemo, useEffect } from 'react';
import Image from 'next/image';
import { motion, AnimatePresence } from 'framer-motion';
import { RealCafeCard, type RealCafe } from '@/components/gb/cards';
import { MS } from '@/components/gb/kit';
import { BrandCafeCard, SeeAllOutletsRow } from '@/components/gb/BrandCafeCard';
import { useLiveStatus } from '@/components/gb/useLiveStatus';
import { collapseForQuery, dropdownRows, type LatLng } from '@/components/gb/brand-group';
import { getSavedCoords } from '@/components/gb/location';

const staggerContainer = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.04 }
  }
};

const cardVariant = {
  hidden: { opacity: 0, y: 16, scale: 0.98 },
  show: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { type: 'spring', stiffness: 300, damping: 26 }
  },
  exit: { opacity: 0, scale: 0.96, transition: { duration: 0.15 } }
};

interface FilterOption {
  id: string;
  label: string;
  icon?: string;
  countBadge?: (cafes: RealCafe[]) => number;
}

export default function CafeListing({ cafes }: { cafes: RealCafe[] }) {
  const [q, setQ] = useState('');
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [activeFilter, setActiveFilter] = useState('all');
  // Client-only, read after mount so the server and first client render agree.
  const [me, setMe] = useState<LatLng | null>(null);
  useEffect(() => { setMe(getSavedCoords()); }, []);
  const [sortBy, setSortBy] = useState<'distance' | 'rating' | 'name'>('distance');

  const filters: FilterOption[] = [
    { id: 'all', label: 'ALL', icon: 'storefront' },
    {
      id: 'open',
      label: 'OPEN NOW',
      icon: 'bolt',
      countBadge: (list) => list.filter(c => c.acceptingOrders !== false).length
    },
    {
      id: 'near',
      label: 'NEAR ME',
      icon: 'near_me',
      countBadge: (list) => list.filter(c => (c.distanceKm ?? 99) <= 1.0).length
    },
    {
      id: 'rated',
      label: 'TOP RATED',
      icon: 'star',
      countBadge: (list) => list.filter(c => (c.avg_rating ?? 0) >= 4.8).length
    },
  ];

  // Search & Filter Pipeline
  const filteredCafes = useMemo(() => {
    let result = [...cafes];
    const query = q.trim().toLowerCase();

    // 1. Text Query Matching
    if (query) {
      result = result.filter(c =>
        c.name.toLowerCase().includes(query) ||
        c.address?.toLowerCase().includes(query) ||
        c.city?.toLowerCase().includes(query) ||
        c.brand_name?.toLowerCase().includes(query) ||
        c.outlet_area?.toLowerCase().includes(query)
      );
    }

    // 2. Category / Vibe Filter
    switch (activeFilter) {
      case 'open':
        result = result.filter(c => c.acceptingOrders !== false);
        break;
      case 'near':
        result = result.filter(c => (c.distanceKm ?? 99) <= 1.0);
        break;
      case 'rated':
        result = result.filter(c => (c.avg_rating ?? 0) >= 4.8);
        break;
    }

    // 3. Sorting
    if (sortBy === 'distance') {
      result.sort((a, b) => (a.distanceKm ?? 99) - (b.distanceKm ?? 99));
    } else if (sortBy === 'rating') {
      result.sort((a, b) => (b.avg_rating ?? 0) - (a.avg_rating ?? 0));
    } else if (sortBy === 'name') {
      result.sort((a, b) => a.name.localeCompare(b.name));
    }

    return result;
  }, [cafes, q, activeFilter, sortBy]);
  const liveFiltered = useLiveStatus(filteredCafes);

  return (
    <div className="flex flex-col w-full font-sans pb-16 sm:pb-24">

      {/* 1. EDITORIAL HEADER & BRAND VIBE */}
      <div className="relative flex flex-col items-center justify-center text-center mt-6 sm:mt-12 mb-8 sm:mb-12 px-4">

        {/* Decorative Floating Stickers */}
        <motion.div
          className="absolute -left-2 sm:-left-4 lg:left-[12%] -top-6 sm:-top-8 block pointer-events-none select-none drop-shadow-xl z-40"
          initial={{ opacity: 0, rotate: -20, scale: 0.5, y: 20 }}
          animate={{ opacity: 0.95, rotate: -12, scale: 1, y: [0, -10, 0] }}
          transition={{
            default: { type: "spring", damping: 15, delay: 0.3 },
            y: { duration: 2.8, repeat: Infinity, repeatType: "mirror", ease: "easeInOut", delay: 0.6 },
          }}
        >
          <div className="w-[65px] h-[65px] sm:w-[160px] sm:h-[160px] relative">
            <Image src="/cafes/burger_sticker.png" alt="Burger" fill className="object-contain" unoptimized />
          </div>
        </motion.div>

        <motion.div
          className="absolute -right-2 sm:right-12 lg:right-[12%] -top-2 sm:top-10 block pointer-events-none select-none drop-shadow-xl z-40"
          initial={{ opacity: 0, rotate: 20, scale: 0.5, y: -20 }}
          animate={{ opacity: 0.95, rotate: 15, scale: 1, y: [0, 10, 0] }}
          transition={{
            default: { type: "spring", damping: 15, delay: 0.4 },
            y: { duration: 3.2, repeat: Infinity, repeatType: "mirror", ease: "easeInOut", delay: 0.7 },
          }}
        >
          <div className="w-[60px] h-[60px] sm:w-[150px] sm:h-[150px] relative">
            <Image src="/cafes/pizza_sticker.png" alt="Pizza" fill className="object-contain" unoptimized />
          </div>
        </motion.div>

        {/* Hero Title */}
        <div className="relative inline-flex flex-col items-center z-30">
          <h1
            className="text-[38px] sm:text-[76px] lg:text-[92px] font-black tracking-normal leading-[0.9] uppercase text-[#0F172A] drop-shadow-sm flex flex-wrap justify-center gap-x-2 sm:gap-x-4"
            style={{ fontFamily: 'var(--font-anton)' }}
          >
            <span>DISCOVER</span>
            <span className="text-[#0055D4]">CAFÉS</span>
          </h1>

          {/* Cursive Annotation placed cleanly below the title */}
          <motion.div
            className="absolute -bottom-7 sm:-bottom-9 right-0 sm:right-2 text-[#0055D4] -rotate-[5deg] pointer-events-none select-none"
            style={{ fontFamily: 'var(--font-caveat)', fontSize: 'clamp(22px, 3.6vw, 30px)' }}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.2, type: 'spring' }}
          >
            find your next cup
          </motion.div>
        </div>

        <p className="mt-10 sm:mt-12 text-[#64748B] text-[15px] sm:text-[17px] font-medium tracking-wide max-w-lg mx-auto">
          Skip the line. Pre-order fresh specialty coffee & food from campus favorites.
        </p>
      </div>

      {/* 2. SEARCH & LIVE SUGGESTIONS (MOBILE-FIRST) */}
      <div className="relative max-w-[680px] mx-auto w-full z-30 px-4 mb-6 sm:mb-8">
        <div className={`
          flex items-center gap-3 bg-white border 
          ${isSearchFocused
            ? 'border-[#0055D4] shadow-[0_8px_30px_rgba(0,85,212,0.12)] ring-4 ring-[#0055D4]/10'
            : 'border-black/[0.08] shadow-[0_2px_12px_rgba(0,0,0,0.04)]'} 
          rounded-[20px] px-4 sm:px-5 py-3.5 sm:py-4 transition-all duration-300 ease-out relative
        `}>
          <MS name="search" size={22} color={isSearchFocused ? "#0055D4" : "#64748B"} />

          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onFocus={() => setIsSearchFocused(true)}
            onBlur={() => setTimeout(() => setIsSearchFocused(false), 220)}
            placeholder="Search cafes, coffee roasters, areas..."
            autoComplete="off"
            spellCheck={false}
            suppressHydrationWarning
            className="flex-1 border-none outline-none text-[15px] sm:text-[16.5px] bg-transparent text-[#0F172A] placeholder:text-[#94A3B8] font-medium"
          />

          {q && (
            <button
              onClick={() => setQ('')}
              className="p-1 rounded-full hover:bg-slate-100 transition-colors text-slate-400 hover:text-slate-700"
              aria-label="Clear search"
            >
              <MS name="close" size={18} />
            </button>
          )}

          {/* Desktop Keyboard Shortcut Badge */}
          {!q && (
            <div className="hidden sm:flex items-center gap-1 bg-slate-100 text-slate-400 px-2 py-0.5 rounded text-[11px] font-mono font-semibold">
              <span>⌘</span><span>K</span>
            </div>
          )}

          {/* Quick Suggestion Dropdown */}
          <AnimatePresence>
            {isSearchFocused && (
              <motion.div
                initial={{ opacity: 0, y: 8, scale: 0.99 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 4, scale: 0.99 }}
                className="absolute top-[112%] left-0 w-full bg-white border border-black/[0.08] rounded-[20px] shadow-[0_20px_50px_rgba(15,23,42,0.12)] p-4 sm:p-5 overflow-hidden z-50 backdrop-blur-xl"
              >
                {!q ? (
                  <div className="flex flex-col gap-4 text-left">
                    <div>
                      <div className="text-[10.5px] font-extrabold text-[#94A3B8] tracking-widest uppercase mb-2">
                        Quick Tags
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {['DTU Campus', 'North Campus', 'Specialty Roasters', 'Cold Brew', 'Bakery'].map(tag => (
                          <button
                            key={tag}
                            onMouseDown={() => setQ(tag)}
                            className="bg-[#F1F5F9] hover:bg-[#0055D4] hover:text-white text-[#334155] px-3 py-1 rounded-full text-[12.5px] font-medium transition-colors"
                          >
                            {tag}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="border-t border-slate-100 pt-3">
                      <div className="text-[10.5px] font-extrabold text-[#94A3B8] tracking-widest uppercase mb-2">
                        Popular Near Campus
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {cafes.slice(0, 4).map(c => (
                          <div
                            key={c.id}
                            onMouseDown={() => setQ(c.name)}
                            className="flex items-center justify-between p-2 rounded-xl hover:bg-slate-50 cursor-pointer transition-colors text-left"
                          >
                            <span className="text-[13.5px] font-bold text-[#0F172A] truncate">{c.name}</span>
                            <span className="text-[11.5px] text-[#64748B] font-semibold flex items-center gap-0.5">
                              {c.distanceKm} km
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="text-left py-1">
                    <div className="text-[11px] font-extrabold text-[#94A3B8] tracking-widest uppercase mb-2">
                      Matching Results ({filteredCafes.length})
                    </div>
                    {dropdownRows(filteredCafes).map(({ key, label, cafe }) => (
                      <div
                        key={key}
                        onMouseDown={() => setQ(label)}
                        className="py-2 px-3 rounded-lg hover:bg-slate-50 cursor-pointer flex items-center justify-between"
                      >
                        <span className="text-[14px] font-medium text-[#0F172A]">{label}</span>
                        <span className="text-[12px] text-[#0055D4] font-semibold">{cafe.address}</span>
                      </div>
                    ))}
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* 3. HORIZONTAL FILTER RAIL (TOUCH-FRIENDLY & SCROLLABLE) */}
      <div className="w-full max-w-[1500px] mx-auto px-4 sm:px-6 lg:px-8 mb-6 sm:mb-8">
        <div className="flex items-center justify-between gap-3 flex-wrap lg:flex-nowrap">

          {/* Scrollable Filter Chips */}
          <div className="flex items-center gap-2 overflow-x-auto pb-2 pt-1 w-full lg:w-auto scrollbar-none [&::-webkit-scrollbar]:hidden touch-pan-x -mx-4 px-4 sm:mx-0 sm:px-0">
            {filters.map(filter => {
              const isActive = activeFilter === filter.id;
              const badgeCount = filter.countBadge ? filter.countBadge(cafes) : null;

              return (
                <button
                  key={filter.id}
                  onClick={() => setActiveFilter(filter.id)}
                  className={`flex-none inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 rounded-full text-[12.5px] sm:text-[13px] font-bold tracking-tight transition-all duration-200 border select-none active:scale-95 ${isActive
                    ? 'bg-[#0055D4] text-white border-[#0055D4] shadow-md shadow-[#0055D4]/20 scale-[1.02]'
                    : 'bg-white/90 text-[#334155] border-black/[0.08] hover:border-black/[0.15] hover:bg-white'
                    }`}
                >
                  {filter.icon && (
                    <MS
                      name={filter.icon}
                      size={15}
                      color={isActive ? "#ffffff" : "#64748B"}
                    />
                  )}
                  <span>{filter.label}</span>
                  {badgeCount != null && badgeCount > 0 && (
                    <span className={`text-[10.5px] px-1.5 py-0.2 rounded-full font-bold ${isActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                      }`}>
                      {badgeCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Quick Sort & Desktop Map Toggle Right */}
          <div className="hidden lg:flex items-center gap-3 flex-none ml-auto">
            {/* Sort Selector */}
            <div className="relative inline-flex items-center bg-white border border-black/[0.08] rounded-full px-3 py-1.5 text-[12.5px] font-semibold text-[#334155]">
              <MS name="sort" size={15} className="mr-1 text-slate-400" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="bg-transparent outline-none cursor-pointer pr-2 text-[#0F172A] font-bold"
              >
                <option value="distance">Nearest First</option>
                <option value="rating">Top Rated</option>
                <option value="name">Alphabetical</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* 4. RESULTS COUNT BAR */}
      <div className="w-full max-w-[1500px] mx-auto px-4 sm:px-6 lg:px-8 mb-4 flex items-center justify-between gap-3 text-[11.5px] sm:text-[12px] font-bold tracking-widest text-[#0F172A] uppercase">
        <div className="flex items-center flex-wrap">
          {filteredCafes.length} CAFÉS AROUND DTU
          <span className="text-[#94A3B8] font-semibold ml-2 normal-case tracking-normal hidden sm:inline">· Updated just now</span>
          {activeFilter !== 'all' && <span className="text-[#0055D4] ml-2 hidden sm:inline">· Filter Active</span>}
        </div>
        {/* Mobile/tablet sort pill, mirrors the desktop one */}
        <div className="lg:hidden relative inline-flex items-center flex-none bg-white border border-black/[0.08] rounded-full pl-3 pr-2 py-1.5 text-[11px] sm:text-[12.5px] font-semibold text-[#334155] normal-case tracking-normal">
          <MS name="sort" size={14} className="mr-1.5 text-slate-400" />
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="bg-transparent outline-none cursor-pointer pr-1 text-[#0F172A] font-bold"
          >
            <option value="distance">Nearest First</option>
            <option value="rating">Top Rated</option>
            <option value="name">Alphabetical</option>
          </select>
        </div>
      </div>

      {/* 5. MAIN CONTENT AREA: DESKTOP SPLIT MAP OR STANDARD GRID */}
      <div className="w-full max-w-[1500px] mx-auto px-4 sm:px-6 lg:px-8">

        {/* Empty State */}
        {filteredCafes.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col items-center justify-center py-20 px-4 bg-white/60 rounded-[24px] border border-black/[0.06] text-center"
          >
            <div className="w-14 h-14 rounded-full bg-blue-50 text-[#0055D4] flex items-center justify-center mb-3">
              <MS name="storefront" size={28} />
            </div>
            <h3 className="text-xl font-bold text-[#0F172A] mb-1">No spots match your search</h3>
            <p className="text-slate-500 text-[14px] max-w-sm mb-4">
              Try adjusting your search query or reset your filters to see all available campus cafes.
            </p>
            <button
              onClick={() => { setQ(''); setActiveFilter('all'); }}
              className="bg-[#0055D4] text-white px-5 py-2.5 rounded-full text-[13.5px] font-bold hover:bg-[#0044ab] transition-colors shadow-sm"
            >
              Reset All Filters
            </button>
          </motion.div>
        ) : (
          /* Responsive Layout */
          <motion.div
            className="grid gap-5 sm:gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3"
            variants={staggerContainer}
            initial="hidden"
            animate="show"
          >
            {collapseForQuery(liveFiltered, q, me).map(e => (
              <motion.div key={e.kind === 'single' ? e.cafe.slug : e.brandSlug} variants={cardVariant} layout>
                {e.kind === 'single'
                  ? <RealCafeCard cafe={e.cafe} coverHeight={210} />
                  : (<><BrandCafeCard entry={e} coverHeight={210} />{q.trim() && <SeeAllOutletsRow entry={e} me={me} />}</>)}
              </motion.div>
            ))}
          </motion.div>
        )}

        {filteredCafes.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-40px' }}
            transition={{ type: 'spring', damping: 20, delay: 0.1 }}
            className="mt-10 flex justify-center"
          >
            <div className="inline-flex items-center gap-3 pl-2.5 pr-5 py-2.5 rounded-full border border-dashed border-[#0055D4]/25 bg-[#0055D4]/[0.04]">
              <span className="w-8 h-8 rounded-full bg-[#0055D4] flex items-center justify-center flex-none">
                <MS name="local_cafe" size={16} color="#ffffff" />
              </span>
              <span className="text-[13px] sm:text-[13.5px] font-bold text-[#0055D4] tracking-tight">
                More cafes joining every week
              </span>
            </div>
          </motion.div>
        )}

      </div>

    </div>
  );
}
