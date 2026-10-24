import Link from 'next/link';

// Plain text on purpose: this is the passage a search or answer engine can quote,
// so it has to be real HTML copy and state concrete facts.
export default function WhatIsGrabbit() {
  return (
    <section className="bg-[#FAFAF7] px-5 py-16 sm:py-20">
      <div className="mx-auto max-w-[720px] text-[#0F172A]">
        <h2
          className="text-[32px] sm:text-[44px] font-normal uppercase leading-[1.05] tracking-wide mb-5"
          style={{ fontFamily: 'var(--font-anton)' }}
        >
          What is Grabbit?
        </h2>
        <p className="text-[16px] sm:text-[17px] leading-relaxed text-[#0F172A]/80">
          Grabbit is a cafe pre-order platform in Delhi NCR. You pick a cafe, choose from its live menu,
          pay online with UPI, card or netbanking, and collect your order at the counter without standing
          in the queue. You get WhatsApp updates as the order moves from confirmed to preparing to ready.
          There is nothing to install: Grabbit opens in your browser. Grabbit is order-ahead for pickup,
          not a delivery marketplace like Zomato or Swiggy, although some partner cafes arrange their own
          delivery. It is built by Unified Nexgrade and lists cafes at DTU and around Rohini, Pitampura,
          Ashok Vihar, Karol Bagh, Model Town and Meerut.
        </p>
        <p className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-[15px] font-semibold text-[#0055D4]">
          <Link href="/cafes" className="underline underline-offset-4">Browse cafes</Link>
          <Link href="/guides/cafes-near-dtu" className="underline underline-offset-4">Cafes near DTU</Link>
          <Link href="/partner" className="underline underline-offset-4">Own a cafe?</Link>
        </p>
      </div>
    </section>
  );
}
