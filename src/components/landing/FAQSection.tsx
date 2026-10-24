'use client';

import { useState, useEffect, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';

const faqs = [
  {
    q: 'How does Grabbit work?',
    a: 'Browse menus from cafes near you, customize your order, choose a pickup time, and pay online with UPI, card, or netbanking. Your order is ready when you arrive, no queue.',
  },
  {
    q: 'Where is Grabbit available?',
    a: 'Grabbit (also known as LetsGrabbit) is now live in Delhi NCR. Order ahead from your favourite cafes in and around Delhi.',
  },
  {
    q: 'How do I pay for my order?',
    a: 'Checkout is prepaid: pay online with UPI, card, or netbanking and your order goes straight to the cafe.',
  },
  {
    q: 'How do I get updates on my order?',
    a: 'Order status updates are sent via WhatsApp at every step: from confirmed, to prepping, to ready for pickup. No new app to install.',
  },
  {
    q: 'Can I schedule a pickup for later?',
    a: 'Yes. Set any pickup time that works: 15 minutes from now or hours ahead. No fixed slots, no limits. That is LetsGrabbit.',
  },
  {
    q: 'Is there an app to download?',
    a: 'Grabbit works in your browser, no app required. Just bookmark letsgrabbit.com and order ahead in seconds.',
  },
];

type SubmitState = 'idle' | 'submitting' | 'success' | 'error';

function ContactSupportDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [email, setEmail] = useState('');
  const [question, setQuestion] = useState('');
  const [state, setState] = useState<SubmitState>('idle');
  // Portals to document.body, which is only there once mounted on the client - render
  // nothing at all until then, matching the server's output, rather than branching on
  // typeof document at render time (a hydration-mismatch antipattern).
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const handleClose = () => {
    onClose();
    // Reset after the close animation has had time to run, so the form doesn't
    // visibly blank out while it's still fading away.
    setTimeout(() => {
      setEmail('');
      setQuestion('');
      setState('idle');
    }, 300);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!question.trim() || state === 'submitting') return;
    setState('submitting');
    try {
      const res = await fetch('/api/proxy/grabit/support/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() || null, question: question.trim() }),
      });
      if (!res.ok) throw new Error('request failed');
      setState('success');
    } catch {
      setState('error');
    }
  };

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div className="absolute inset-0 bg-[#111317]/50 backdrop-blur-sm" onClick={handleClose} />
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="relative w-full max-w-[440px] bg-[#FAFAF7] rounded-[24px] p-6 sm:p-8 shadow-[0_24px_60px_-12px_rgba(0,0,0,0.25)] border border-white/60"
          >
            <button
              onClick={handleClose}
              aria-label="Close"
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-black/5 hover:bg-black/10 flex items-center justify-center transition-colors"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" viewBox="0 0 24 24">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>

            {state === 'success' ? (
              <div className="flex flex-col items-center text-center py-4">
                <div className="w-14 h-14 rounded-full bg-[#0757D5]/10 flex items-center justify-center mb-4">
                  <svg className="w-7 h-7 text-[#0757D5]" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                    <path d="M20 6 9 17l-5-5" />
                  </svg>
                </div>
                <h3 className="text-[20px] uppercase tracking-wide text-[#111317] mb-2" style={{ fontFamily: 'var(--font-anton)' }}>
                  Question sent!
                </h3>
                <p className="text-[14px] text-slate-600 font-medium leading-relaxed mb-6">
                  Your question has been sent to the team. Expect a reply soon.
                </p>
                <button
                  onClick={handleClose}
                  className="bg-[#0757D5] hover:bg-[#0047B8] text-white font-bold text-[13px] tracking-wide uppercase py-3 px-6 rounded-xl transition-colors"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit}>
                <h3
                  className="text-[22px] sm:text-[25px] leading-[1.1] tracking-wide font-normal uppercase text-[#111317] mb-2"
                  style={{ fontFamily: 'var(--font-anton)' }}
                >
                  <span>ASK US </span>
                  <span className="text-[#0757D5]">ANYTHING</span>
                </h3>
                <p className="text-[13.5px] text-slate-600 font-medium leading-relaxed mb-5">
                  Send your question straight to the team, no email app needed.
                </p>

                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Your question
                </label>
                <textarea
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  required
                  maxLength={3000}
                  rows={4}
                  placeholder="What do you want to know?"
                  className="w-full rounded-xl border border-slate-200 bg-white p-3.5 text-[14px] text-[#111317] placeholder:text-slate-400 focus:outline-none focus:border-[#0757D5]/50 focus:ring-2 focus:ring-[#0757D5]/10 resize-none mb-4"
                />

                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Email (optional, so we can reply)
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-slate-200 bg-white p-3.5 text-[14px] text-[#111317] placeholder:text-slate-400 focus:outline-none focus:border-[#0757D5]/50 focus:ring-2 focus:ring-[#0757D5]/10 mb-5"
                />

                {state === 'error' && (
                  <p className="text-[13px] text-red-600 font-medium mb-4">
                    Couldn&apos;t send that, try again in a moment.
                  </p>
                )}

                <button
                  type="submit"
                  disabled={!question.trim() || state === 'submitting'}
                  className="w-full bg-[#0757D5] hover:bg-[#0047B8] disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold text-[13px] tracking-wide uppercase py-3.5 rounded-xl transition-colors"
                >
                  {state === 'submitting' ? 'Sending…' : 'Send question'}
                </button>
              </form>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}

function SupportCard() {
  const [dialogOpen, setDialogOpen] = useState(false);

  return (
    <div className="mt-8 lg:mt-10 w-full max-w-[420px] rounded-[24px] sm:rounded-[28px] bg-white/75 backdrop-blur-xl border border-white/90 p-6 sm:p-7 relative overflow-hidden shadow-[0_16px_36px_-10px_rgba(0,0,0,0.06),0_0_0_1px_rgba(255,255,255,0.8)_inset] transition-all duration-300 hover:shadow-[0_20px_45px_-10px_rgba(7,87,213,0.12)] hover:border-slate-200/80">
      <div className="relative z-10 flex flex-col">
        {/* Header Title */}
        <h3
          className="text-[22px] sm:text-[25px] leading-[1.1] tracking-wide font-normal uppercase text-[#111317] mb-2"
          style={{ fontFamily: 'var(--font-anton)' }}
        >
          <span>STILL HAVE </span>
          <span className="text-[#0757D5]">QUESTIONS?</span>
        </h3>

        {/* Subtitle */}
        <p className="text-[13.5px] sm:text-[14px] text-slate-600 font-medium leading-relaxed mb-6">
          Can&apos;t find the answer you&apos;re looking for? Our support team is here to help.
        </p>

        {/* Action Buttons */}
        <div className="flex flex-col gap-3">
          {/* Contact Support Button (Clean Glass / White Card) */}
          <button
            onClick={() => setDialogOpen(true)}
            className="w-full bg-white/95 hover:bg-white text-[#111317] font-bold text-[13px] sm:text-[13.5px] tracking-wide uppercase py-3.5 px-4 rounded-xl sm:rounded-2xl border border-slate-200/80 shadow-[0_2px_8px_-2px_rgba(0,0,0,0.05)] hover:border-[#0757D5]/40 hover:shadow-[0_6px_20px_-4px_rgba(7,87,213,0.14)] hover:-translate-y-0.5 active:translate-y-0 transition-all flex items-center justify-center gap-2.5 group cursor-pointer"
          >
            <svg
              className="w-[17px] h-[17px] text-[#0757D5] group-hover:scale-110 transition-transform"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              viewBox="0 0 24 24"
            >
              <rect x="2" y="4" width="20" height="16" rx="2" />
              <path d="m2 6 10 7L22 6" />
            </svg>
            <span>CONTACT SUPPORT</span>
          </button>
        </div>
      </div>

      <ContactSupportDialog open={dialogOpen} onClose={() => setDialogOpen(false)} />
    </div>
  );
}

export default function FAQSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const toggleOpen = (index: number) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  return (
    <section className="pt-12 pb-24 md:pt-16 md:pb-32 bg-[#FAFAF7] relative text-[#111317] selection:bg-[#0757D5] selection:text-white border-b border-slate-200/60">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:pl-12 lg:pr-12 relative z-10 flex flex-col lg:flex-row items-start min-h-[720px] lg:min-h-[850px]">

        {/* Left Column: Headline */}
        <div className="w-full lg:w-[42%] flex flex-col z-20 py-12 lg:py-0 pr-0 lg:pr-12 lg:sticky lg:top-32">
          <h1
            className="text-[14vw] min-[380px]:text-[64px] sm:text-[76px] lg:text-[88px] xl:text-[96px] leading-[1.05] tracking-[0.02em] font-normal uppercase text-[#111317] mb-6 lg:mb-8"
            style={{ fontFamily: 'var(--font-anton)' }}
          >
            <span>YOU ASK,</span><br />
            <span className="text-[#0757D5]">WE ANSWER!</span>
          </h1>
          <p className="text-[16px] lg:text-[17px] text-[#4A4E58] font-medium leading-[1.6] max-w-[420px] border-l-2 border-[#0757D5]/30 pl-4">
            Everything you need to know about skipping the queue and pre-ordering your coffee with Grabbit.
          </p>

          {/* Support card sits here on desktop, sticky alongside the accordions */}
          <div className="hidden lg:block">
            <SupportCard />
          </div>
        </div>

        {/* Right Column: Accordions */}
        <div className="w-full lg:w-[58%] flex flex-col gap-4 mt-8 lg:mt-0 z-20">
          {faqs.map((faq, index) => {
            const isOpen = openIndex === index;
            return (
              <motion.div
                key={index}
                initial={false}
                animate={{ borderRadius: isOpen ? 16 : 48 }}
                transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                className={`border-2 overflow-hidden transition-colors duration-300 ${isOpen
                    ? 'border-[#0757D5] bg-[#0757D5]/[0.02]'
                    : 'border-slate-200 bg-white hover:border-[#0757D5]/40'
                  }`}
              >
                <button
                  onClick={() => toggleOpen(index)}
                  className="w-full flex items-center justify-between text-left px-6 py-5 sm:px-8 sm:py-6 cursor-pointer focus:outline-none"
                >
                  <span
                    className={`text-[18px] sm:text-[22px] tracking-wide uppercase transition-colors duration-300 ${isOpen ? 'text-[#0757D5]' : 'text-slate-900'}`}
                    style={{ fontFamily: 'var(--font-anton)' }}
                  >
                    {faq.q}
                  </span>

                  {/* Plus/Minus Icon */}
                  <div className={`shrink-0 w-8 h-8 rounded-full flex items-center justify-center transition-colors duration-300 ml-4 ${isOpen ? 'bg-[#0757D5] text-white' : 'bg-slate-100 text-slate-900'}`}>
                    <motion.div
                      animate={{ rotate: isOpen ? 45 : 0 }}
                      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                      className="text-xl font-light leading-none"
                    >
                      +
                    </motion.div>
                  </div>
                </button>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                    >
                      <div className="px-6 pb-6 sm:px-8 sm:pb-8 text-slate-600 font-medium text-[15px] leading-relaxed max-w-2xl pt-2">
                        {faq.a}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })}
        </div>

        {/* Support card again here for mobile/tablet, after the FAQs instead of above them */}
        <div className="lg:hidden w-full flex justify-center">
          <SupportCard />
        </div>

      </div>
    </section>
  );
}
