'use client';
/**
 * A place's own page on the Ramyun House site, grown out of its card on the landing (RamyunExperience runs
 * the transition): the landing's host bunny, flown in and now big, says its line over what the place offers.
 * Wi-Fi: the network and the password, each a tap to copy. Feedback: a rating and a note for the team, the
 * bunny reacting to the stars. Games: the games themselves. Directions: the address, the hours and the
 * way there. The menu is a place too, with a page of its own (RamyunMenu).
 */
import dynamic from 'next/dynamic';
import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import { MS } from '@/components/gb/kit';
import { GoogleG } from './DineInParts';
import GrabbitMascot, { MascotRoute, type MascotHandle } from './GrabbitMascot';
import type { Place } from './RamyunHome';
import { copyText, reducedMotion, useFlash } from './ramyunKit';
import { Said, Swap, talkMs } from './ramyunTalk';

/** The games come with their page; RamyunExperience fetches them early, once the landing has settled. */
const GameDeck = dynamic(() => import('@/components/games/TableGames').then((m) => m.GameDeck), {
  ssr: false,
  loading: () => <div className="rm-p-loading" aria-hidden="true" />,
});

export type PagePlace = Exclude<Place, 'menu'>;

const COPY: Record<PagePlace, { title: string; line: string }> = {
  wifi: { title: 'Free Wi-Fi', line: "It's on the house. Copy and connect!" },
  feedback: { title: 'Tell us how it was', line: 'How was everything? Be honest!' },
  games: { title: 'Play while you wait', line: "Bet you can't beat my score!" },
  directions: { title: 'Come find us', line: "Follow me, it's this way!" },
};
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
    return <p className="rm-p-lead">It&apos;s free for guests: ask at the counter for the password.</p>;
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
}) {
  const bunny = useRef<MascotHandle>(null);
  const [line, setLine] = useState(
    place === 'feedback' && initialRating ? RATED[initialRating] : COPY[place].line,
  );
  // A giggle, in place of the line for a moment, when the bunny is tapped.
  const [aside, setAside] = useState<string | null>(null);
  const [drawn, setDrawn] = useState(false);
  const giggle = useRef(0);
  const asideTimer = useRef(0);
  const shown = aside ?? line;

  useEffect(() => () => window.clearTimeout(asideTimer.current), []);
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
  const tickle = () => {
    bunny.current?.hop('small');
    bunny.current?.hearts();
    setAside(GIGGLES[giggle.current++ % GIGGLES.length]);
    window.clearTimeout(asideTimer.current);
    asideTimer.current = window.setTimeout(() => setAside(null), 2400);
  };

  return (
    <div className="gb-wide rm-root rm-p" data-place={place}>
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
          <button type="button" className="rm-p-mascot rm-place-bunny" onClick={tickle} aria-label="Say hi to the Grabbit bunny">
            <GrabbitMascot ref={bunny} pose={place} />
          </button>
        </div>
      </div>

      <main className="rm-p-main">
        <h1 id="rm-place-title" tabIndex={-1} className="rm-p-title">
          {COPY[place].title}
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
      </main>
    </div>
  );
}
