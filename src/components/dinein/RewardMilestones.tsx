'use client';
/**
 * The guest's way up a cafe's stamp card, told as milestones: a track across the top with "You are here"
 * over the last one reached and how many stamps the next one is away, then each milestone in a column
 * with whether it's reached, what it gives and how to get it. Everything comes from the card itself (its
 * tiers, the guest's stamps); the first stop is joining, which is where coins start if the cafe pays them.
 * A free dish shows its photo where the menu has one; coins and money off show the landing's 3D coin and tag.
 * Not logged in, the guest sees the same milestones from the start, with nothing reached: nobody's stamps are known.
 */
import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { MS } from '@/components/gb/kit';
import { inr } from '@/components/gb/format';
import { WalletButtons } from '@/components/gb/WalletButtons';
import type { LoyaltyBalance, StampStatus, StampTier } from '@/lib/loyalty';
import { Prop3D } from './GrabbitMascot';
import type { PropIcon } from './mascot3d';

type Stop = {
  key: string;
  at: number;
  label: string;
  gives: string;
  /** The flat icon, and the 3D prop drawn over it where there is one. */
  icon: string;
  prop: PropIcon | null;
  photo: string | null;
  rules: string[];
};

const STAMP_RULE = 'One stamp per day on any paid order';
const ICON: Record<StampTier['reward_type'], string> = { free_item: 'redeem', flat_off: 'local_offer', coins: 'account_balance_wallet' };
const PROP: Record<StampTier['reward_type'], PropIcon | null> = { free_item: null, flat_off: 'tag', coins: 'coin' };
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
/** An icon kept out of what's read out: its ligature text would be. */
const Ic = (props: { name: string; size?: number; fill?: boolean }) => (
  <span className="rm-ic" aria-hidden="true">
    <MS {...props} />
  </span>
);

function gives(t: StampTier): string {
  if (t.reward_type === 'flat_off') return t.value > 0 ? `${inr(t.value)} off your next order` : 'Off your next order';
  if (t.reward_type === 'coins') return t.value > 0 ? `${plural(t.value, 'coin')} added to your wallet` : 'Coins added to your wallet';
  return 'On the house, on your next order';
}

function rules(t: StampTier): string[] {
  return [
    `Collect ${plural(t.stamps, 'stamp')} on this card`,
    STAMP_RULE,
    t.reward_type === 'coins' ? 'The coins land in your wallet as soon as you reach it' : 'Nothing to claim: it shows up at your next checkout',
  ];
}

export function RewardMilestones({
  head,
  guest = false,
  slug,
  stamps,
  coins,
  photoFor,
}: {
  /** What sits above the track in its card: the guest's coins. */
  head?: ReactNode;
  /** Not logged in: the cafe's milestones, from the start, without anyone's stamps on them. */
  guest?: boolean;
  /** The cafe, for adding the card to a phone's wallet. */
  slug: string;
  stamps: StampStatus;
  coins: LoyaltyBalance | null;
  /** A photo for a free item, where the menu has one of that dish. */
  photoFor?: (label: string) => string | null;
}) {
  const earn = coins && Number(coins.earn_pct) > 0 ? Number(coins.earn_pct) : 0;
  const tiers = [...stamps.tiers].sort((a, b) => a.stamps - b.stamps);
  const stops: Stop[] = [
    {
      key: 'join',
      at: 0,
      label: guest ? 'Join' : 'Joined',
      gives: earn ? `${earn}% back as coins on every order` : 'A stamp on every paid order',
      icon: 'workspace_premium',
      prop: earn ? 'coin' : 'star',
      photo: null,
      rules: [
        'Log in with your phone number when you order',
        ...(earn ? [`Every order earns coins worth ${earn}% of it`] : []),
        STAMP_RULE,
      ],
    },
    ...tiers.map((t) => ({
      key: `t${t.stamps}`,
      at: t.stamps,
      label: t.reward_label,
      gives: gives(t),
      icon: ICON[t.reward_type] ?? 'redeem',
      prop: PROP[t.reward_type] ?? null,
      photo: t.reward_type === 'free_item' ? (photoFor?.(t.reward_label) ?? null) : null,
      rules: rules(t),
    })),
  ];
  const have = guest ? 0 : stamps.stamps;
  const here = stops.reduce((h, s, i) => (have >= s.at ? i : h), 0);
  const next = stops[here + 1] ?? null;
  const left = next ? next.at - have : 0;
  const toFill = Math.max(0, stamps.card_size - have);

  // The track scrolls sideways when the card has many stops: keep "You are here" in view.
  const track = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const el = track.current;
    const on = el?.querySelector<HTMLElement>('[data-here]');
    if (el && on && el.scrollWidth > el.clientWidth) el.scrollLeft = on.offsetLeft - el.clientWidth / 2 + on.offsetWidth / 2;
  }, [here]);

  /** How much of the line on from stop i is done: all of it once the next stop is reached. */
  const fill = (i: number) => {
    const a = stops[i].at;
    const b = stops[i + 1]?.at;
    if (b === undefined) return 0;
    return Math.max(0, Math.min(1, (have - a) / (b - a)));
  };

  const art = (s: Stop, size: number) =>
    s.photo ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={s.photo} alt="" loading="lazy" decoding="async" />
    ) : s.prop ? (
      <span className="rm-ms-prop">
        <Prop3D name={s.prop} fallback={<MS name={s.icon} size={size} fill />} />
      </span>
    ) : (
      <Ic name={s.icon} size={size} fill />
    );

  return (
    <>
      <div className="rm-p-card rm-ms-card">
        {head}
        <div className="rm-ms-trackwrap">
          <ol ref={track} className="rm-ms-track" aria-label={guest ? 'Milestones' : `Milestones: ${plural(have, 'stamp')} collected`}>
            {stops.map((s, i) => (
              <li
                key={s.key}
                className="rm-ms-stop"
                data-reached={have >= s.at ? '' : undefined}
                data-here={i === here ? '' : undefined}
                style={{ '--ms-fill': fill(i) } as CSSProperties}
              >
                {i === here && <span className="rm-ms-pin">{guest ? 'Start here' : 'You are here'}</span>}
                <span className="rm-ms-node">{art(s, 19)}</span>
                <span className="rm-ms-name">{s.label}</span>
                {i > 0 && <span className="rm-ms-at">{plural(s.at, 'stamp')}</span>}
              </li>
            ))}
          </ol>
          <p className="rm-ms-next">
            {guest ? (
              next && (
                <>
                  Collect <b>{next.at}</b> {next.at === 1 ? 'stamp' : 'stamps'} for <b>{next.label}</b>. Log in to see how many you
                  have.
                </>
              )
            ) : next ? (
              <>
                Collect <b>{left}</b> more {left === 1 ? 'stamp' : 'stamps'} to reach <b>{next.label}</b>
              </>
            ) : toFill > 0 ? (
              <>
                Every reward on this card is yours. <b>{toFill}</b> more {toFill === 1 ? 'stamp fills' : 'stamps fill'} it and start
                a fresh one.
              </>
            ) : (
              <>Card complete! Your next stamp starts a fresh card.</>
            )}
          </p>
        </div>
      </div>

      <h2 className="rm-ms-h">How to reach milestones</h2>
      <ol className="rm-p-card rm-ms-list">
        {stops.map((s, i) => {
          const state = i === here ? 'here' : have >= s.at ? 'done' : 'ahead';
          return (
            <li key={s.key} className="rm-ms-item" data-state={state} data-last={i === stops.length - 1 ? '' : undefined}>
              <span className="rm-ms-badge">{art(s, 22)}</span>
              <div className="rm-ms-body">
                <div className="rm-ms-head">
                  <h3>{s.label}</h3>
                  {state === 'here' ? (
                    <span className="rm-ms-chip" data-kind="here">
                      {guest ? 'Start here' : 'You are here'}
                    </span>
                  ) : state === 'done' ? (
                    <span className="rm-ms-chip" data-kind="done">
                      Achieved
                    </span>
                  ) : guest ? (
                    <span className="rm-ms-chip" data-kind="ahead">
                      {plural(s.at, 'stamp')}
                    </span>
                  ) : (
                    <span className="rm-ms-chip" data-kind="ahead">
                      <Ic name="trending_up" size={13} />
                      {s === next ? 'Order more to unlock' : `${plural(s.at - have, 'stamp')} to go`}
                    </span>
                  )}
                </div>
                <p className="rm-ms-gives">{s.gives}</p>
                <details className="rm-ms-rules" open={s === next || undefined}>
                  <summary>
                    Eligibility criteria
                    <Ic name="expand_more" size={18} />
                  </summary>
                  <ul>
                    {s.rules.map((r) => (
                      <li key={r}>{r}</li>
                    ))}
                  </ul>
                </details>
              </div>
            </li>
          );
        })}
      </ol>
      {!guest && (
        <div className="rm-ms-wallet">
          <WalletButtons slug={slug} />
        </div>
      )}
    </>
  );
}
