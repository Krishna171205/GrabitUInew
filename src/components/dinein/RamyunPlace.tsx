'use client';
/**
 * A place's own page on the Ramyun House site, grown out of its card on the landing (RamyunExperience runs
 * the transition): the landing's host bunny, flown in and now big, says its line over what the place offers.
 * Wi-Fi: the network and the password, each a tap to copy. Feedback: a rating and a note for the team, the
 * bunny reacting to the stars. Games: the games themselves. Directions: the address, the hours and the
 * way there. The menu is a place too, with a page of its own (RamyunMenu).
 * A Grabbit cafe has three more (GrabbitPlaces): Rewards, the guest's coins and stamps there once logged in;
 * Offers, its live offers and a way to bring a friend (with the guest's referral code, where the cafe's
 * wallet pays a bonus for one); and Book a table, its booking form or its waitlist.
 */
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useContext, useEffect, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import { useBookingForm, type BookingMode } from '@/components/gb/BookingSheet';
import { inr } from '@/components/gb/format';
import { MS } from '@/components/gb/kit';
import { offerHeadline, offerTerms, type GrabbitOffer } from '@/components/gb/offers';
import { StampCard } from '@/components/gb/StampCard';
import { fmtDay, fmtTime, type BookingInfo } from '@/lib/booking';
import type { LoyaltyBalance, StampStatus } from '@/lib/loyalty';
import { formatPaise } from '@/lib/utils';
import type { CafeWalletConfig } from '@/lib/wallet';
import { GoogleG } from './DineInParts';
import { ReferSteps, type ReferState } from './ReferSteps';
import { RewardMilestones } from './RewardMilestones';
import GrabbitMascot, { MascotRoute, wornShades, type MascotHandle } from './GrabbitMascot';
import { MascotKindContext, SAY_HI } from './mascotKind';
import { NewYearContext } from './NewYear';
import type { Place } from './RamyunHome';
import { copyText, paletteVars, reducedMotion, shareLink, useFlash, type CafePalette } from './ramyunKit';
import type { CafeFlair } from './popFlair';
import { SPUN, Said, Swap, talkMs } from './ramyunTalk';

/** The games come with their page; RamyunExperience fetches them early, once the landing has settled. */
const GameDeck = dynamic(() => import('@/components/games/TableGames').then((m) => m.GameDeck), {
  ssr: false,
  loading: () => <div className="rm-p-loading" aria-hidden="true" />,
});

export type PagePlace = Exclude<Place, 'menu'>;

/**
 * What a Grabbit cafe's own places work from: the cafe (coins, stamps and a referral bonus are each per cafe),
 * whether the guest is logged in and where logging in starts, its live offers, the path of the page a guest
 * shares with a friend, and its bookings (null when it takes none).
 */
export type GrabbitPlaces = {
  slug: string;
  cafeId: number;
  isLoggedIn: boolean;
  loginHref: string;
  offers: GrabbitOffer[];
  sharePath: string;
  booking: BookingInfo | null;
  /** A photo of the dish a free-item reward gives, where the menu has one: the milestones show it. */
  rewardPhoto?: (label: string) => string | null;
};

const COPY: Record<PagePlace, { title: string; line: string }> = {
  wifi: { title: 'Free Wi-Fi', line: "It's on the house. Copy and connect!" },
  feedback: { title: 'Tell us how it was', line: 'How was everything? Be honest!' },
  games: { title: 'Play while you wait', line: "Bet you can't beat my score!" },
  directions: { title: 'Come find us', line: "Follow me, it's this way!" },
  rewards: { title: 'Your rewards', line: 'Ooh, rewards! Let’s take a look.' },
  offers: { title: 'Offers & refer a friend', line: 'Bring a friend along next time!' },
  book: { title: 'Book a table', line: 'How many of you are coming?' },
};
/** Wi-Fi the cafe hasn't given us: asked about at the counter, not called free, which nobody has said. */
const NO_WIFI = { title: 'Wi-Fi', line: 'Ask the team at the counter!' };
/** The customer's token, not a staff one, for what a guest fetches here (a staff member can be a guest too). */
const AS_GUEST = { 'x-grabbit-actor': 'customer' };
const count = (n: number) => Number(n).toLocaleString('en-IN', { maximumFractionDigits: 2 });
/** What the bunny says to each rating. */
const RATED = ['', 'Oh no. What went wrong?', 'We can do better. What should we fix?', 'Okay! What would make it great?', 'Yay! Good to hear!', 'You made my day!'];
const GIGGLES = ['Hehe, that tickles!', 'Boing!', 'Again! Again!'];

type Say = (line: string, mood?: 'hop' | 'hearts') => void;

/** An icon kept out of its button's or line's accessible name: its ligature text would be read out. */
const Ic = (props: { name: string; size?: number; fill?: boolean }) => (
  <span className="rm-ic" aria-hidden="true">
    <MS {...props} />
  </span>
);

function WifiBody({ wifi, say }: { wifi: { ssid: string; password: string | null } | null; say: Say }) {
  const [copied, flash] = useFlash();
  if (!wifi) {
    return <p className="rm-p-lead">Ask at the counter whether there&apos;s Wi-Fi and how to join.</p>;
  }
  const copy = async (what: 'network name' | 'password', text: string) => {
    if (!(await copyText(text))) return;
    flash(what);
    say(what === 'password' ? 'Copied! Now open your Wi-Fi settings.' : 'Got the name! Now the password.', 'hop');
  };
  const row = (label: 'Network' | 'Password', what: 'network name' | 'password', value: string | null) => (
    <div className="rm-p-row">
      <div className="rm-p-row-text">
        <small>{label}</small>
        <b className={value ? 'rm-p-mono' : undefined}>{value ?? 'None, it’s an open network'}</b>
      </div>
      {value && (
        <button type="button" className="rm-p-copy" data-done={copied === what ? '' : undefined} onClick={() => copy(what, value)}>
          <Ic name={copied === what ? 'check' : 'content_copy'} size={18} />
          {copied === what ? 'Copied' : 'Copy'}
          <span className="sr-only"> the {what}</span>
        </button>
      )}
    </div>
  );
  return (
    <>
      <p className="rm-p-lead">Copy the password, then join from your phone&apos;s Wi-Fi settings.</p>
      <div className="rm-p-card rm-p-ticket">
        {row('Network', 'network name', wifi.ssid)}
        {row('Password', 'password', wifi.password)}
      </div>
      <p className="sr-only" aria-live="polite">
        {copied ? `The ${copied} is copied.` : ''}
      </p>
      <ol className="rm-p-steps">
        <li>
          <span aria-hidden="true">1</span>Tap Copy next to the password
        </li>
        <li>
          <span aria-hidden="true">2</span>Open Settings, then Wi-Fi
        </li>
        <li>
          <span aria-hidden="true">3</span>
          <span>
            Pick <b>{wifi.ssid}</b> and paste it in
          </span>
        </li>
      </ol>
    </>
  );
}

function FeedbackBody({
  cafeName,
  endpoint,
  extra,
  reviewUrl,
  initialRating,
  say,
  onBack,
}: {
  cafeName: string;
  endpoint: string;
  /** Sent along with the rating and comment (e.g. the table, for Grabbit's table feedback). */
  extra?: Record<string, string | null>;
  reviewUrl?: string | null;
  /** The stars tapped on the landing's card, if the guest came that way. */
  initialRating?: number;
  say: Say;
  onBack: () => void;
}) {
  const [rating, setRating] = useState(initialRating ?? 0);
  const [text, setText] = useState('');
  const [state, setState] = useState<'edit' | 'sending' | 'error' | 'sent'>('edit');

  const rate = (n: number) => {
    setRating(n);
    say(RATED[n], n >= 4 ? 'hearts' : 'hop');
  };
  const send = async (e: FormEvent) => {
    e.preventDefault();
    if (!rating || state === 'sending') return;
    setState('sending');
    try {
      const r = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...extra, rating, comment: text.trim() || null }),
      });
      if (!r.ok) throw new Error(String(r.status));
      setState('sent');
      say("Thank you! I'll pass it on.", 'hearts');
    } catch {
      setState('error');
      say("Hmm, that didn't go through.", 'hop');
    }
  };

  const google = reviewUrl && (
    <a className="rm-p-btn rm-p-btn-quiet" href={reviewUrl} target="_blank" rel="noopener noreferrer">
      {GoogleG}
      Rate us on Google
    </a>
  );

  if (state === 'sent') {
    return (
      <div className="rm-p-thanks" role="status">
        <p className="rm-p-lead">Your note is with the team at {cafeName}. Thanks for taking the time.</p>
        <div className="rm-p-actions">
          <button type="button" className="rm-p-btn" onClick={onBack}>
            Back to {cafeName}
          </button>
          {google}
        </div>
      </div>
    );
  }
  return (
    <form className="rm-p-form" onSubmit={send}>
      <p className="rm-p-lead">A quick note goes straight to the team, and only they read it.</p>
      <div className="rm-p-card">
        <div role="radiogroup" aria-label="Your rating" className="rm-p-stars">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={rating === n}
              aria-label={`${n} star${n > 1 ? 's' : ''}`}
              className="rm-p-star"
              data-on={n <= rating ? '' : undefined}
              style={{ '--n': n } as CSSProperties}
              onClick={() => rate(n)}
            >
              <Ic name="star" size={34} fill />
            </button>
          ))}
        </div>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={1000}
          rows={4}
          aria-label="Your note"
          placeholder="Tell us what you loved, or what we could do better."
          className="rm-p-note"
        />
      </div>
      <button type="submit" className="rm-p-btn" disabled={rating === 0 || state === 'sending'}>
        {state === 'sending' ? 'Sending…' : 'Send feedback'}
      </button>
      {state === 'error' && (
        <p role="alert" className="rm-p-error">
          Couldn&apos;t send just now. Try again.
        </p>
      )}
      <p className="rm-p-fine">{rating === 0 ? 'Pick a rating to send.' : 'Anonymous: no name or number is attached.'}</p>
      {google && <div className="rm-p-actions">{google}</div>}
    </form>
  );
}

function DirectionsBody({
  address,
  hoursLine,
  mapsHref,
  say,
}: {
  address?: string | null;
  hoursLine: string | null;
  mapsHref: string | null;
  say: Say;
}) {
  const [copied, flash] = useFlash();
  return (
    <>
      {address && <p className="rm-p-lead rm-p-address">{address}</p>}
      {hoursLine && (
        <p className="rm-p-hours">
          <Ic name="schedule" size={18} />
          {hoursLine}
        </p>
      )}
      <div className="rm-p-actions">
        {mapsHref && (
          <a className="rm-p-btn" href={mapsHref} target="_blank" rel="noopener noreferrer">
            <Ic name="near_me" size={20} />
            Open in Google Maps
          </a>
        )}
        {address && (
          <button
            type="button"
            className="rm-p-btn rm-p-btn-quiet"
            onClick={async () => {
              if (!(await copyText(address))) return;
              flash('address');
              say('Copied! Paste it into your cab app.', 'hop');
            }}
          >
            <Ic name={copied ? 'check' : 'content_copy'} size={19} />
            <span aria-live="polite">{copied ? 'Address copied' : 'Copy address'}</span>
          </button>
        )}
      </div>
    </>
  );
}

/** The cafe's coins and stamp card and where the guest is on them; `guest` when they aren't logged in: the rewards, but nobody's coins or stamps. */
type Rewards = { coins: LoyaltyBalance | null; stamps: StampStatus | null; guest: boolean };

/**
 * The guest's coins and stamps at the cafe. Logged out, the cafe's rewards on their own, where the API shows them
 * without a login; where it doesn't (live, today) it's 'login', as it is once a login has lapsed.
 */
function useRewards(g: GrabbitPlaces, tries: number) {
  const [got, setGot] = useState<Rewards | 'login' | 'loading' | 'error'>('loading');
  useEffect(() => {
    let live = true;
    setGot('loading');
    const get = async <T,>(path: string) => {
      const r = await fetch(`/api/proxy/grabit/${path}?cafeId=${g.cafeId}`, { headers: AS_GUEST });
      if (r.status === 401) throw new Error('login');
      if (!r.ok) throw new Error(String(r.status));
      return (await r.json()) as T;
    };
    void Promise.allSettled([get<LoyaltyBalance>('loyalty'), get<StampStatus>('loyalty/stamps')]).then(([c, s]) => {
      if (!live) return;
      const coins = c.status === 'fulfilled' && c.value?.active ? c.value : null;
      const stamps = s.status === 'fulfilled' && s.value?.active ? s.value : null;
      if (!g.isLoggedIn) {
        // Only something to earn is worth showing before a login: coins, or a stamp card with rewards on it.
        const card = stamps?.tiers.length ? stamps : null;
        return setGot(coins || card ? { coins, stamps: card, guest: true } : 'login');
      }
      const failed = [c, s].flatMap((x) => (x.status === 'rejected' ? [(x.reason as Error).message] : []));
      if (failed.includes('login')) return setGot('login');
      if (failed.length === 2) return setGot('error');
      setGot({ coins, stamps, guest: false });
    });
    return () => {
      live = false;
    };
  }, [g.isLoggedIn, g.cafeId, tries]);
  return got;
}

function RewardsBody({ g, cafeName }: { g: GrabbitPlaces; cafeName: string }) {
  const [tries, setTries] = useState(0);
  const got = useRewards(g, tries);
  if (got === 'login') {
    return (
      <>
        <p className="rm-p-lead">Log in with your phone number to see the coins and stamps you collect at {cafeName}.</p>
        <div className="rm-p-actions">
          <Link className="rm-p-btn" href={g.loginHref}>
            <Ic name="login" size={20} />
            Log in
          </Link>
        </div>
      </>
    );
  }
  if (got === 'loading') {
    return (
      <>
        <p className="sr-only" role="status">
          Loading your rewards
        </p>
        <div className="rm-p-card rm-p-skel" aria-hidden="true" />
      </>
    );
  }
  if (got === 'error') {
    return (
      <>
        <p className="rm-p-lead">Couldn&apos;t load your rewards just now.</p>
        <div className="rm-p-actions">
          <button type="button" className="rm-p-btn" onClick={() => setTries((n) => n + 1)}>
            Try again
          </button>
        </div>
      </>
    );
  }
  const { coins, stamps, guest } = got;
  if (!coins && !stamps) {
    return <p className="rm-p-lead">{cafeName} hasn&apos;t started rewards yet. Check back on your next visit!</p>;
  }
  const worth = coins ? Math.floor(Number(coins.points) * Number(coins.redeem_value_per_point)) : 0;
  const per = coins ? Number(coins.redeem_value_per_point) : 0;
  const head = guest ? (
    <div className="rm-ms-coins">
      <div>
        <p className="rm-ms-guest-t">{coins && stamps ? 'Collect coins & stamps' : coins ? 'Collect coins' : 'Collect stamps'}</p>
        <p className="rm-ms-coins-rate">Log in to see yours</p>
      </div>
      <Link className="rm-ms-history rm-ms-go" href={g.loginHref}>
        <Ic name="login" size={16} />
        Log in
      </Link>
    </div>
  ) : (
    coins && (
      <div className="rm-ms-coins">
        <div>
          <p className="rm-ms-coins-n">
            <b>{count(coins.points)}</b> coins
          </p>
          {/* What they're worth, where a coin isn't simply a rupee. */}
          <p className="rm-ms-coins-rate">
            {per > 0 && `1 coin = ${inr(per)}`}
            {per !== 1 && worth > 0 && `${per > 0 ? ' · ' : ''}worth ${inr(worth)}`}
          </p>
        </div>
        <Link className="rm-ms-history" href={`/coins/${encodeURIComponent(g.slug)}`}>
          View history
          <Ic name="chevron_right" size={16} />
        </Link>
      </div>
    )
  );
  // A stamp card with rewards on it reads as milestones, with the coins over its track.
  if (stamps?.tiers.length) {
    return <RewardMilestones head={head} guest={guest} slug={g.slug} stamps={stamps} coins={coins} photoFor={g.rewardPhoto} />;
  }
  return (
    <>
      {coins && (
        <div className="rm-p-card rm-ms-card">
          {head}
          {(Number(coins.earn_pct) > 0 || Number(coins.min_points_to_redeem) > 0) && (
            <ul className="rm-p-facts rm-ms-facts">
              {Number(coins.earn_pct) > 0 && (
                <li>
                  <Ic name="redeem" size={18} />
                  Earn {count(coins.earn_pct)}% back as coins on every order
                </li>
              )}
              {Number(coins.min_points_to_redeem) > 0 && (
                <li>
                  <Ic name="check" size={18} />
                  Spend them once you have {count(coins.min_points_to_redeem)}
                </li>
              )}
            </ul>
          )}
        </div>
      )}
      {stamps && (
        <div className="rm-p-stamps">
          <StampCard stamp={stamps} cafeName={cafeName} slug={g.slug} />
        </div>
      )}
    </>
  );
}

const GUEST: ReferState = { kind: 'guest' };
const LOADING: ReferState = { kind: 'loading' };

/**
 * The guest's referral at the cafe, where its wallet pays a bonus for one: their code, the bonus it brings both
 * sides, the cafe's rules for spending it and how the code has done. Not logged in, none of it can be known.
 */
function useReferral(g: GrabbitPlaces): ReferState {
  const [found, setFound] = useState<{ cafeId: number; state: ReferState } | null>(null);
  useEffect(() => {
    if (!g.isLoggedIn) return;
    let live = true;
    const get = async <T,>(path: string): Promise<T | null> => {
      const r = await fetch(`/api/proxy/grabit/${path}`, { headers: AS_GUEST });
      return r.ok ? ((await r.json()) as T) : null;
    };
    (async (): Promise<ReferState> => {
      const me = await get<{ id?: number }>('auth/me');
      if (!me?.id) return { kind: 'none' };
      const wallet = await get<{ config?: Partial<CafeWalletConfig> }>(`wallet/${me.id}?cafeId=${g.cafeId}`);
      const cfg = wallet?.config;
      const bonusPaise = cfg?.enabled ? Number(cfg.referral_bonus_paise) : 0;
      if (!(bonusPaise > 0)) return { kind: 'none' };
      const r = await get<{ referralCode?: string; totalReferred?: number; bonusEarned?: number }>(
        `wallet/referral/${me.id}?cafeId=${g.cafeId}`,
      );
      if (!r?.referralCode) return { kind: 'none' };
      return {
        kind: 'ready',
        referral: {
          code: r.referralCode,
          bonusPaise,
          maxPct: Number(cfg?.bonus_max_pct) || 0,
          minOrderPaise: Number(cfg?.min_order_paise) || 0,
          expiryDays: Number(cfg?.bonus_expiry_days) || null,
          referred: Number(r.totalReferred) || 0,
          earnedPaise: Number(r.bonusEarned) || 0,
        },
      };
    })()
      // No code: sharing the page still works.
      .catch((): ReferState => ({ kind: 'none' }))
      .then((state) => {
        if (live) setFound({ cafeId: g.cafeId, state });
      });
    return () => {
      live = false;
    };
  }, [g.isLoggedIn, g.cafeId]);
  if (!g.isLoggedIn) return GUEST;
  return found?.cafeId === g.cafeId ? found.state : LOADING;
}

function OffersBody({ g, cafeName, say }: { g: GrabbitPlaces; cafeName: string; say: Say }) {
  const refer = useReferral(g);
  const referral = refer.kind === 'ready' ? refer.referral : null;
  const [copied, flash] = useFlash();
  const copyCode = async () => {
    if (!referral || !(await copyText(referral.code))) return;
    flash('code');
    say('Copied! Now send it to a friend.', 'hop');
  };
  const share = async () => {
    const text = referral
      ? `Use my code ${referral.code} at ${cafeName}: we both get ${formatPaise(referral.bonusPaise)} when you first add money to your wallet there.`
      : `Have a look at ${cafeName}:`;
    const done = await shareLink({ title: cafeName, text, url: new URL(g.sharePath, window.location.origin).href });
    if (done === 'copied') say('Link copied! Send it to a friend.', 'hop');
    else if (done === 'shared') say('Yay! Thanks for spreading the word.', 'hearts');
  };
  return (
    <>
      {g.offers.length > 0 ? (
        <>
          <p className="rm-p-lead">What&apos;s on at {cafeName} right now.</p>
          <ul className="rm-p-offers">
            {g.offers.map((o) => {
              // The terms worked out from the offer's own fields read better than its free-text description.
              const terms = offerTerms(o).join(' · ') || o.description;
              return (
                <li key={o.id} className="rm-p-card rm-p-offer">
                  <span className="rm-p-offer-ic" aria-hidden="true">
                    <MS name="local_offer" size={20} />
                  </span>
                  <span className="rm-p-offer-text">
                    <b>{offerHeadline(o)}</b>
                    {terms && <small>{terms}</small>}
                  </span>
                </li>
              );
            })}
          </ul>
        </>
      ) : (
        <p className="rm-p-lead">No offers on right now. Check back on your next visit!</p>
      )}

      <ReferSteps
        state={refer}
        cafeName={cafeName}
        loginHref={g.loginHref}
        copied={copied === 'code'}
        onCopy={() => void copyCode()}
        onShare={() => void share()}
      />
    </>
  );
}

/** The booking form or the waitlist, laid out like the rest of these pages (BookingSheet's, on the plain one). */
function BookForm({ slug, info, mode, say }: { slug: string; info: BookingInfo; mode: BookingMode; say: Say }) {
  const f = useBookingForm(slug, info, mode);
  if (f.needLogin) {
    return (
      <>
        <p className="rm-p-lead">Log in first, so the cafe can reach you about your table.</p>
        <div className="rm-p-actions">
          <Link className="rm-p-btn" href={f.loginHref}>
            <Ic name="login" size={20} />
            Log in
          </Link>
        </div>
      </>
    );
  }
  const booking = mode === 'booking';
  return (
    <form
      className="rm-p-form rm-p-book"
      onSubmit={(e) => {
        e.preventDefault();
        if (f.ready) void f.submit();
      }}
    >
      <p className="rm-p-lead">
        {booking ? 'Pick a day and a time: the cafe confirms your table.' : 'Join the queue: the cafe calls you when your table is ready.'}
      </p>
      <div className="rm-p-card rm-p-fields">
        {booking && (
          <fieldset className="rm-p-field">
            <legend>Day</legend>
            <div className="gb-scroll rm-p-chips">
              {f.days.map((d, i) => (
                <button key={d} type="button" className="rm-p-chip" aria-pressed={d === f.date} onClick={() => f.setDate(d)}>
                  {i === 0 ? 'Today' : fmtDay(`${d}T12:00:00Z`, 'UTC')}
                </button>
              ))}
            </div>
          </fieldset>
        )}
        <fieldset className="rm-p-field">
          <legend>Guests</legend>
          <div className="rm-p-stepper">
            <button type="button" aria-label="Fewer guests" disabled={f.party <= 1} onClick={() => f.setParty((p) => p - 1)}>
              <Ic name="remove" size={20} />
            </button>
            <output aria-live="polite">{f.party}</output>
            <button
              type="button"
              aria-label="More guests"
              disabled={f.party >= info.max_party}
              onClick={() => f.setParty((p) => p + 1)}
            >
              <Ic name="add" size={20} />
            </button>
          </div>
        </fieldset>
        {booking && (
          <fieldset className="rm-p-field">
            <legend>Time</legend>
            {f.slots === null ? (
              <p className="rm-p-fine">Checking tables…</p>
            ) : f.slots.length === 0 ? (
              <p className="rm-p-fine">No tables free that day.</p>
            ) : (
              <div className="rm-p-times">
                {f.slots.map((s) => (
                  <button
                    key={s}
                    type="button"
                    className="rm-p-chip"
                    aria-pressed={s === f.slot}
                    onClick={() => {
                      f.setSlot(s);
                      say(`${fmtTime(s, f.tz)}? Lovely!`, 'hop');
                    }}
                  >
                    {fmtTime(s, f.tz)}
                  </button>
                ))}
              </div>
            )}
          </fieldset>
        )}
        <label className="rm-p-field">
          <span>Name</span>
          <input
            className="rm-p-input"
            value={f.name}
            onChange={(e) => f.setName(e.target.value)}
            placeholder="Your name"
            autoComplete="name"
          />
        </label>
        {!booking && (
          <label className="rm-p-field">
            <span>Phone</span>
            <input
              className="rm-p-input"
              value={f.phone}
              onChange={(e) => f.setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
              placeholder="10-digit mobile number"
              inputMode="numeric"
              autoComplete="tel"
            />
          </label>
        )}
        {booking && (
          <label className="rm-p-field">
            <span>Note (optional)</span>
            <input
              className="rm-p-input"
              value={f.note}
              onChange={(e) => f.setNote(e.target.value)}
              placeholder="Birthday, window seat…"
              maxLength={200}
            />
          </label>
        )}
      </div>
      {f.error && (
        <p role="alert" className="rm-p-error">
          {f.error}
        </p>
      )}
      <button type="submit" className="rm-p-btn" disabled={!f.ready}>
        {f.busy ? 'Sending…' : booking ? 'Request table' : 'Join waitlist'}
      </button>
    </form>
  );
}

function BookBody({ g, say }: { g: GrabbitPlaces; say: Say }) {
  const info = g.booking;
  const modes: BookingMode[] = [];
  if (info?.bookings_open) modes.push('booking');
  if (info?.waitlist_open) modes.push('waitlist');
  const [picked, setPicked] = useState<BookingMode | null>(null);
  const mode = picked && modes.includes(picked) ? picked : modes[0];
  if (!info || !mode) return <p className="rm-p-lead">Tables aren&apos;t being booked right now: just walk in.</p>;
  return (
    <>
      {modes.length > 1 && (
        <div className="rm-p-seg" role="group" aria-label="How to get a table">
          {modes.map((m) => (
            <button key={m} type="button" aria-pressed={m === mode} onClick={() => setPicked(m)}>
              <Ic name={m === 'booking' ? 'event_seat' : 'hourglass_top'} size={18} />
              {m === 'booking' ? 'Book ahead' : 'Join the waitlist'}
            </button>
          ))}
        </div>
      )}
      <BookForm key={mode} slug={g.slug} info={info} mode={mode} say={say} />
    </>
  );
}

export default function RamyunPlace({
  place,
  cafeName,
  onBack,
  wifi,
  address,
  hoursLine,
  mapsHref,
  reviewUrl,
  feedbackEndpoint,
  feedbackExtra,
  initialRating,
  grabbit,
  palette,
  flair,
  soft,
}: {
  place: PagePlace;
  cafeName: string;
  onBack: () => void;
  wifi: { ssid: string; password: string | null } | null;
  address?: string | null;
  hoursLine: string | null;
  mapsHref: string | null;
  reviewUrl?: string | null;
  feedbackEndpoint: string;
  /** Sent with the feedback besides the rating and comment. */
  feedbackExtra?: Record<string, string | null>;
  /** Feedback opened from a star on the landing's card: that rating, already picked. */
  initialRating?: number;
  /** A Grabbit cafe's own places (rewards, offers, booking): what they work from. */
  grabbit?: GrabbitPlaces;
  /** The cafe's own colours, as on its landing. */
  palette?: CafePalette | null;
  /** The landing's dress (popFlair.ts), as on its landing. */
  flair?: CafeFlair;
  /** That dress without its hard edges. */
  soft?: boolean;
}) {
  const bunny = useRef<MascotHandle>(null);
  const mascot = useContext(MascotKindContext);
  const newYear = useContext(NewYearContext);
  const [line, setLine] = useState(
    place === 'feedback' && initialRating
      ? RATED[initialRating]
      : place === 'games' && newYear
        ? 'New year, new high score?'
        : (place === 'wifi' && !wifi ? NO_WIFI : COPY[place]).line,
  );
  // A giggle, in place of the line for a moment, when the bunny is tapped or spun.
  const [aside, setAside] = useState<string | null>(null);
  const [drawn, setDrawn] = useState(false);
  const giggle = useRef(0);
  const asideTimer = useRef(0);
  const shown = aside ?? line;

  useEffect(() => () => window.clearTimeout(asideTimer.current), []);
  // Wi-Fi that arrives after the page opens (it's fetched): the bunny's line for it.
  useEffect(() => {
    if (place === 'wifi' && wifi) setLine((l) => (l === NO_WIFI.line ? COPY.wifi.line : l));
  }, [place, wifi]);
  // The way there draws itself once the page has grown into place.
  useEffect(() => {
    if (place !== 'directions') return;
    if (reducedMotion()) {
      setDrawn(true);
      return;
    }
    const t = window.setTimeout(() => setDrawn(true), 520);
    return () => window.clearTimeout(t);
  }, [place]);
  useEffect(() => {
    bunny.current?.talk(talkMs(shown));
  }, [shown]);

  const say: Say = (next, mood) => {
    window.clearTimeout(asideTimer.current);
    setAside(null);
    setLine(next);
    if (mood) bunny.current?.hop('small');
    if (mood === 'hearts') bunny.current?.hearts();
  };
  /** Says `text` in place of the page's line for `ms`. */
  const quip = (text: string, ms: number) => {
    setAside(text);
    window.clearTimeout(asideTimer.current);
    asideTimer.current = window.setTimeout(() => setAside(null), ms);
  };
  const tickle = () => {
    bunny.current?.hop('small');
    bunny.current?.hearts();
    // In its sunglasses (put on over the cards: the pop flair), a peace sign.
    if (flair === 'pop' && wornShades()) bunny.current?.shades();
    quip(GIGGLES[giggle.current++ % GIGGLES.length], 2400);
  };
  /** Flicked round in a spin: hearts, and a whee. */
  const spun = () => {
    bunny.current?.hearts();
    quip(SPUN[giggle.current++ % SPUN.length], 2200);
  };

  return (
    <div className="gb-wide rm-root rm-p" data-place={place} data-palette={palette ? '' : undefined} data-flair={flair} data-soft={soft ? '' : undefined} style={paletteVars(palette)}>
      <header className="rm-p-bar">
        <button type="button" className="rm-p-back" onClick={onBack} aria-label={`Back to ${cafeName}`}>
          <MS name="arrow_back" size={22} />
        </button>
        <span className="rm-p-crumb">{cafeName}</span>
      </header>

      <div className="rm-p-hero">
        <div className="rm-p-say" aria-live="polite">
          <Swap k={shown} kind="pop">
            <p className="rm-c-bubble">
              <Said text={shown} />
            </p>
          </Swap>
        </div>
        <div className="rm-p-stage">
          {place === 'directions' && <MascotRoute className="rm-p-route" drawn={drawn} />}
          <button type="button" className="rm-p-mascot rm-place-bunny" onClick={tickle} aria-label={SAY_HI[mascot]}>
            <GrabbitMascot ref={bunny} pose={place} onGrab={(what) => what === 'spin' && spun()} shades={flair === 'pop'} />
          </button>
        </div>
      </div>

      <main className="rm-p-main">
        <h1 id="rm-place-title" tabIndex={-1} className="rm-p-title">
          {(place === 'wifi' && !wifi ? NO_WIFI : COPY[place]).title}
        </h1>
        {place === 'wifi' && <WifiBody wifi={wifi} say={say} />}
        {place === 'feedback' && (
          <FeedbackBody
            cafeName={cafeName}
            endpoint={feedbackEndpoint}
            extra={feedbackExtra}
            reviewUrl={reviewUrl}
            initialRating={initialRating}
            say={say}
            onBack={onBack}
          />
        )}
        {place === 'games' && (
          <>
            <p className="rm-p-lead">Tic-tac-toe, 2048, mini sudoku and Ludo, right on your phone.</p>
            <div className="rm-p-games">
              <GameDeck />
            </div>
          </>
        )}
        {place === 'directions' && <DirectionsBody address={address} hoursLine={hoursLine} mapsHref={mapsHref} say={say} />}
        {(place === 'rewards' || place === 'offers' || place === 'book') &&
          (!grabbit ? (
            <p className="rm-p-lead">Ask at the counter.</p>
          ) : place === 'rewards' ? (
            <RewardsBody g={grabbit} cafeName={cafeName} />
          ) : place === 'offers' ? (
            <OffersBody g={grabbit} cafeName={cafeName} say={say} />
          ) : (
            <BookBody g={grabbit} say={say} />
          ))}
      </main>
    </div>
  );
}
