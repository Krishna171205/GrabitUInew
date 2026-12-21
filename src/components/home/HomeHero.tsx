'use client';

import { useState, useEffect, useCallback } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import HowGrabbitFilm from './HowGrabbitFilm';
import HomeShowcase, { type HomeShowcaseSlide } from './HomeShowcase';

const SEARCH_SUGGESTIONS = [
  'Search "rolls"',
  'Search "momo"',
  'Search "coffee"',
  'Search "burgers"',
  'Search "sandwiches"',
  'Search "cold brew"',
  'Search "shakes"',
  'Search "pizza"',
  'Search "maggi"',
  'Search "waffles"',
  'Search cafés, dishes, drinks',
];

const SHORT_STEPS = ['Order', 'Accept', 'Prepare', 'Pickup'];

export interface HomeHeroProps {
  me?: {
    name: string | null;
    phone: string | null;
    avatar_url: string | null;
  } | null;
  address?: {
    label: string;
    shortText: string;
  } | null;
  slides?: HomeShowcaseSlide[];
}

function getTimeGreeting() {
  const hour = new Date().getHours();
  return hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
}

export default function HomeHero({ me, address, slides = [] }: HomeHeroProps) {
  const [suggestionIndex, setSuggestionIndex] = useState(0);
  const [timeGreeting, setTimeGreeting] = useState('Welcome back');
  const [activeStep, setActiveStep] = useState(0);
  const [targetStep, setTargetStep] = useState<{ index: number; seq: number } | null>(null);

  useEffect(() => {
    setTimeGreeting(getTimeGreeting());
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setSuggestionIndex((prev) => (prev + 1) % SEARCH_SUGGESTIONS.length);
    }, 2400);
    return () => clearInterval(timer);
  }, []);

  const onStepChange = useCallback((idx: number) => setActiveStep(idx), []);
  const jumpToStep = (index: number) => setTargetStep((prev) => ({ index, seq: (prev?.seq ?? 0) + 1 }));

  const firstName = me?.name?.trim()?.split(' ')[0] || null;
  const locationLabel = address?.label || 'DTU, Delhi';
  const greetingText = firstName ? `${timeGreeting}, ${firstName}` : 'Welcome to Grabbit';

  const accountHref = me ? '/profile' : '/login';
  const accountTitle = me ? `Grabbit Pass · ${firstName || 'Account'}` : 'Sign in to unlock your Grabbit';
  const accountSub = me ? 'Orders, favourites & pickups' : 'Reorder, save & track pickups';

  return (
    <section className="w-full">
      {/* ========================================================================= */}
      {/* MOBILE HERO (< md): Refined neutral surface, story film + elevated dock   */}
      {/* ========================================================================= */}
      <div className="md:hidden flex flex-col w-full bg-gradient-to-b from-white via-[#F8FAFC] to-white pb-1">
        {/* Clean sticky header aligned to the 20px page grid */}
        <header className="px-5 pt-3.5 pb-3 bg-white/95 backdrop-blur-md border-b border-slate-100/90 flex items-center justify-between gap-3 sticky top-0 z-30">
          <div className="flex flex-col min-w-0">
            <Link
              href="/location"
              className="inline-flex items-center gap-1 min-h-[28px] rounded-full bg-slate-50 border border-slate-200/80 px-2.5 py-0.5 text-[12px] font-semibold text-slate-700 hover:bg-slate-100 transition-colors w-fit max-w-full"
            >
              <svg className="w-3 h-3 text-[#0055D4] shrink-0" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" />
              </svg>
              <span className="text-[#0F172A] font-bold truncate">{locationLabel}</span>
              <svg className="w-3 h-3 text-slate-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.4} d="M6 9l6 6 6-6" />
              </svg>
            </Link>
            <h1 className="text-[21px] font-extrabold text-[#0F172A] tracking-[-0.025em] leading-tight mt-1 truncate">
              {greetingText}
            </h1>
          </div>

          <Link
            href={accountHref}
            className="relative w-10 h-10 rounded-full border border-slate-200/90 bg-white shadow-[0_2px_8px_-4px_rgba(15,23,42,0.16)] flex items-center justify-center overflow-hidden shrink-0 text-slate-700 hover:bg-slate-50 active:scale-95 transition"
            aria-label={me ? 'Account' : 'Sign in'}
          >
            {me?.avatar_url ? (
              <Image
                src={me.avatar_url}
                alt="Profile"
                fill
                sizes="40px"
                className="object-cover"
              />
            ) : (
              <svg className="w-[18px] h-[18px]" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.9} d="M15.75 7.5a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.5 19.5a7.5 7.5 0 0115 0" />
              </svg>
            )}
          </Link>
        </header>

        <div className="px-5 pt-3.5 flex flex-col gap-3.5 w-full">
          {/* Elevated minimal search bar */}
          <Link
            href="/explore"
            className="w-full bg-white rounded-2xl px-3.5 py-3 flex items-center gap-2.5 border border-slate-200/80 shadow-[0_4px_14px_-8px_rgba(15,23,42,0.14)] active:scale-[0.99] transition-all group"
          >
            <svg
              className="w-[18px] h-[18px] text-[#0055D4] shrink-0"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2.1}
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
            <div className="relative h-5 overflow-hidden flex-1 flex items-center">
              <AnimatePresence mode="wait">
                <motion.span
                  key={suggestionIndex}
                  initial={{ y: 12, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: -12, opacity: 0 }}
                  transition={{ duration: 0.25, ease: 'easeOut' }}
                  className="text-[14px] text-slate-500 font-medium truncate block absolute left-0"
                >
                  {SEARCH_SUGGESTIONS[suggestionIndex]}
                </motion.span>
              </AnimatePresence>
            </div>
          </Link>

          {/* Hero media card: edge-to-edge video with story bars + clean white account dock */}
          <div className="w-full rounded-[24px] overflow-hidden flex flex-col bg-white ring-1 ring-slate-900/[0.06] shadow-[0_18px_40px_-20px_rgba(15,23,42,0.22)]">
            <HowGrabbitFilm bleed />

            <Link
              href={accountHref}
              className="w-full bg-white hover:bg-slate-50/70 border-t border-slate-100 px-3.5 py-3 flex items-center gap-3 active:bg-slate-50 transition-colors group"
            >
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#1A6CF0] to-[#0044B8] text-white shadow-[0_6px_14px_-6px_rgba(0,85,212,0.65)] flex items-center justify-center shrink-0">
                <svg className="w-[18px] h-[18px]" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.1} d="M15.75 7.5a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.5 19.5a7.5 7.5 0 0115 0" />
                </svg>
              </div>
              <div className="flex flex-col min-w-0 flex-1 text-left">
                <span className="text-[13.5px] font-bold text-[#0F172A] tracking-[-0.01em] truncate leading-tight">
                  {accountTitle}
                </span>
                <span className="text-[11.5px] text-slate-500 font-medium truncate mt-0.5 leading-snug">
                  {accountSub}
                </span>
              </div>
              <span className="shrink-0 inline-flex items-center rounded-full bg-[#0F172A] group-hover:bg-[#0055D4] text-white text-[12px] font-semibold px-3.5 py-1.5 transition-colors">
                {me ? 'Open' : 'Log in'}
              </span>
            </Link>
          </div>
        </div>

        {/* Offers, food & cafés: a section of its own under the card, its slides running to the screen's edges. */}
        {slides.length > 0 && <HomeShowcase slides={slides} />}
      </div>

      {/* ========================================================================= */}
      {/* DESKTOP HERO (>= md): Editorial canvas with ambient pearl light & stepper */}
      {/* ========================================================================= */}
      <div className="hidden md:block w-full">
        <div
          className="relative w-full rounded-[32px] border border-slate-200/75 px-8 lg:px-12 py-9 lg:py-11 shadow-[0_24px_60px_-38px_rgba(15,23,42,0.2)]"
          style={{
            background: 'radial-gradient(85% 115% at 100% 0%, #EEF4FF 0%, #F8FAFC 46%, #FFFFFF 100%)',
          }}
        >
          <div className="grid grid-cols-12 gap-8 lg:gap-12 items-center">
            {/* Left column: eyebrow, headline, subcopy, search & account dock */}
            <div className="col-span-12 lg:col-span-5 flex flex-col items-start">
              <Link
                href="/location"
                className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-slate-200/90 shadow-[0_2px_6px_-2px_rgba(15,23,42,0.08)] text-[12px] font-semibold text-slate-700 hover:border-[#0055D4]/30 transition-colors mb-5"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-[#0055D4]" aria-hidden="true" />
                {locationLabel}
                <svg className="w-3 h-3 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.4} d="M6 9l6 6 6-6" />
                </svg>
              </Link>

              <h1
                className="text-[52px] lg:text-[62px] leading-[0.95] tracking-[-0.01em] select-none mb-4"
                style={{ fontFamily: 'var(--font-anton)' }}
              >
                <span className="text-[#0F172A] block">Order ahead,</span>
                <span className="text-[#0055D4] block">skip the queue</span>
              </h1>

              <p className="text-[15px] text-slate-600 font-medium leading-relaxed mb-6 max-w-[36ch]">
                Live café menus around campus — order ahead and pick up fresh with zero waiting.
              </p>

              {/* Elevated search bar */}
              <Link
                href="/explore"
                className="w-full max-w-[420px] bg-white rounded-2xl px-4 py-3.5 flex items-center gap-3 border border-slate-200/90 shadow-[0_6px_24px_-12px_rgba(15,23,42,0.14)] hover:border-[#0055D4]/40 hover:shadow-[0_10px_28px_-12px_rgba(0,85,212,0.2)] active:scale-[0.99] transition-all group"
              >
                <svg
                  className="w-[18px] h-[18px] text-[#0055D4] shrink-0"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2.1}
                    d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                  />
                </svg>
                <div className="relative h-5 overflow-hidden flex-1 flex items-center">
                  <AnimatePresence mode="wait">
                    <motion.span
                      key={suggestionIndex}
                      initial={{ y: 12, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      exit={{ y: -12, opacity: 0 }}
                      transition={{ duration: 0.25, ease: 'easeOut' }}
                      className="text-[14px] text-slate-500 font-medium truncate block absolute left-0"
                    >
                      {SEARCH_SUGGESTIONS[suggestionIndex]}
                    </motion.span>
                  </AnimatePresence>
                </div>
                <span className="text-[11px] font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md shrink-0">
                  Explore
                </span>
              </Link>

              {/* Unified account row matching mobile */}
              <Link
                href={accountHref}
                className="w-full max-w-[420px] mt-3 bg-white hover:bg-slate-50/70 rounded-2xl p-2.5 pl-3 pr-2.5 flex items-center gap-3 border border-slate-200/85 shadow-[0_4px_16px_-10px_rgba(15,23,42,0.12)] active:scale-[0.99] transition-all group"
              >
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#1A6CF0] to-[#0044B8] text-white shadow-[0_6px_14px_-6px_rgba(0,85,212,0.65)] flex items-center justify-center shrink-0">
                  <svg className="w-[18px] h-[18px]" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.1} d="M15.75 7.5a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.5 19.5a7.5 7.5 0 0115 0" />
                  </svg>
                </div>
                <div className="flex flex-col min-w-0 flex-1 text-left">
                  <span className="text-[13.5px] font-bold text-[#0F172A] tracking-[-0.01em] truncate leading-tight">
                    {accountTitle}
                  </span>
                  <span className="text-[11.5px] text-slate-500 font-medium truncate mt-0.5">
                    {accountSub}
                  </span>
                </div>
                <span className="shrink-0 inline-flex items-center gap-1 rounded-full bg-[#0F172A] group-hover:bg-[#0055D4] text-white text-[12px] font-semibold px-3.5 py-2 transition-colors">
                  {me ? 'Open' : 'Log in'}
                  <span aria-hidden="true">→</span>
                </span>
              </Link>
            </div>

            {/* Right column: seamless film frame + interactive 4-step strip */}
            <div className="col-span-12 lg:col-span-7 flex flex-col items-center lg:items-end gap-3">
              <div className="w-full max-w-[600px]">
                <HowGrabbitFilm targetStep={targetStep} onStepChange={onStepChange} />
              </div>

              <div
                className="w-full max-w-[600px] grid grid-cols-4 gap-2"
                role="tablist"
                aria-label="How Grabbit works steps"
              >
                {SHORT_STEPS.map((label, idx) => {
                  const isActive = idx === activeStep;
                  return (
                    <button
                      key={label}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => jumpToStep(idx)}
                      className={`flex items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-[12px] font-semibold border transition-all cursor-pointer ${
                        isActive
                          ? 'bg-white text-[#0F172A] border-slate-300/90 shadow-[0_4px_12px_-6px_rgba(15,23,42,0.16)]'
                          : 'bg-transparent text-slate-500 border-transparent hover:bg-white/70 hover:text-slate-700'
                      }`}
                    >
                      <span
                        className={`w-4.5 h-4.5 rounded-full grid place-items-center text-[10px] font-bold ${
                          isActive ? 'bg-[#0055D4] text-white' : 'bg-slate-200/80 text-slate-600'
                        }`}
                      >
                        {idx + 1}
                      </span>
                      <span className="truncate">{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {slides.length > 0 && <HomeShowcase slides={slides} variant="desktop-embedded" />}
        </div>
      </div>
    </section>
  );
}
