'use client';
/**
 * Refer a friend, laid out as the rewards' milestones are (RewardMilestones: the same list, badges, chips and
 * folds), so the two read as one. It tells Grabbit's own referral, the one a cafe's wallet pays: the guest shares
 * their code for the cafe, a friend adds money to their wallet there for the first time with it, and both get the
 * cafe's referral bonus as wallet money, to spend on orders there. (Grabbit pays a referral in wallet money, not
 * coins; the bonus and the rules for spending it are the cafe's wallet settings.)
 * Logged in, it shows the guest's code and the cafe's own bonus and rules; where the cafe's wallet pays no
 * referral bonus, only a way to share its page. Not logged in, nothing about the bonus can be known (the
 * settings come with the guest's wallet), so the steps tell how it works without an amount, and logging in
 * gets the code.
 */
import Link from 'next/link';
import { MS } from '@/components/gb/kit';
import { formatPaise } from '@/lib/utils';
import { Prop3D } from './GrabbitMascot';
import type { PropIcon } from './mascot3d';

export type Referral = {
  code: string;
  bonusPaise: number;
  /** The cafe's rules for spending bonus money: how much of an order it pays, the smallest order, how long it lasts. */
  maxPct: number;
  minOrderPaise: number;
  expiryDays: number | null;
  /** Friends who have used the code, and the bonus it has brought in. */
  referred: number;
  earnedPaise: number;
};

/** guest: not logged in. loading: logged in, its wallet on the way. none: the cafe's wallet pays no referral bonus. */
export type ReferState = { kind: 'guest' } | { kind: 'loading' } | { kind: 'none' } | { kind: 'ready'; referral: Referral };

type Step = {
  key: string;
  title: string;
  /** Who it's down to, or what it's worth (hot: the bonus, in the accent). */
  chip: string;
  hot?: boolean;
  gives: string;
  icon: string;
  prop: PropIcon | null;
  fold: string;
  rules: string[];
};

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
/** An icon kept out of what's read out: its ligature text would be. */
const Ic = (props: { name: string; size?: number; fill?: boolean }) => (
  <span className="rm-ic" aria-hidden="true">
    <MS {...props} />
  </span>
);

/** The cafe's rules for spending bonus money, as far as its wallet settings say. */
function spendRules(r: Referral): string[] {
  const out: string[] = [];
  if (r.maxPct >= 100) out.push('Bonus money can pay for a whole order');
  else if (r.maxPct > 0) out.push(`Bonus money pays up to ${r.maxPct}% of an order`);
  if (r.minOrderPaise > 0) out.push(`The wallet pays on orders of ${formatPaise(r.minOrderPaise)} or more`);
  if (r.expiryDays) out.push(`Bonus money lasts ${plural(r.expiryDays, 'day')}`);
  return out.length ? out : ['Pick Pay from wallet when you check out'];
}

function steps(cafeName: string, r: Referral | null): Step[] {
  const bonus = r ? formatPaise(r.bonusPaise) : '';
  return [
    {
      key: 'share',
      title: 'Share your code',
      chip: 'You',
      gives: r ? 'Copy it, or send it from any app' : 'Log in to get your own code',
      // Only icons in the app's Material Symbols subset (app/layout.tsx icon_names) draw: others show as text.
      icon: 'share',
      prop: null,
      fold: 'How to share',
      rules: r
        ? [`It's your code for ${cafeName}`, 'Tap Share your code to send it on WhatsApp or any app']
        : ['Log in with your phone number to see it', 'Then copy it, or send it from any app'],
    },
    {
      key: 'friend',
      title: 'Your friend adds money',
      chip: 'Your friend',
      gives: `Their first top-up at ${cafeName}, with your code`,
      icon: 'group',
      prop: null,
      fold: 'Eligibility criteria',
      rules: ['They enter your code under "Have a referral code?" as they add money', `Only their first top-up at ${cafeName} counts`],
    },
    {
      key: 'bonus',
      title: r ? `You both get ${bonus}` : 'You both get a bonus',
      chip: r ? `${bonus} each` : 'You both',
      hot: true,
      gives: r ? 'It lands in each of your wallets' : 'Log in to see how much',
      icon: 'account_balance_wallet',
      prop: 'coin',
      fold: 'Eligibility criteria',
      rules: r
        ? ['Added once their first top-up goes through', `It's bonus money in your ${cafeName} wallet`]
        : [`Paid by ${cafeName}'s wallet, where it runs a referral bonus`, 'Added once their first top-up goes through'],
    },
    {
      key: 'spend',
      title: 'Spend it here',
      chip: 'Next order',
      gives: 'Pick Pay from wallet at checkout',
      icon: 'shopping_bag',
      prop: 'tag',
      fold: 'Eligibility criteria',
      rules: r ? spendRules(r) : [`Bonus money works on orders at ${cafeName}`, 'Log in to see its rules'],
    },
  ];
}

export function ReferSteps({
  state,
  cafeName,
  loginHref,
  copied,
  onCopy,
  onShare,
}: {
  state: ReferState;
  cafeName: string;
  loginHref: string;
  copied: boolean;
  onCopy: () => void;
  onShare: () => void;
}) {
  const r = state.kind === 'ready' ? state.referral : null;
  return (
    <section className="rm-p-refer" aria-labelledby="rm-refer-title">
      <h2 id="rm-refer-title" className="rm-p-sub">
        Refer a friend
      </h2>
      {state.kind === 'loading' ? null : state.kind === 'none' ? (
        <>
          <p className="rm-p-lead">Know someone who&apos;d love it here? Send them our page.</p>
          <button type="button" className="rm-p-btn" onClick={onShare}>
            <Ic name="share" size={20} />
            Share with a friend
          </button>
        </>
      ) : (
        <>
          <p className="rm-p-lead">
            {r
              ? `Give a friend ${formatPaise(r.bonusPaise)}, get ${formatPaise(r.bonusPaise)} yourself.`
              : 'Log in to get your own code to share.'}
          </p>
          {r && (
            <div className="rm-p-card rm-p-ticket">
              <div className="rm-p-row">
                <div className="rm-p-row-text">
                  <small>Your code</small>
                  <b className="rm-p-mono">{r.code}</b>
                </div>
                <button type="button" className="rm-p-copy" data-done={copied ? '' : undefined} onClick={onCopy}>
                  <Ic name={copied ? 'check' : 'content_copy'} size={18} />
                  {copied ? 'Copied' : 'Copy'}
                  <span className="sr-only"> your code</span>
                </button>
              </div>
              {r.referred > 0 && (
                <div className="rm-p-row">
                  <div className="rm-p-row-text">
                    <small>So far</small>
                    <b>
                      {plural(r.referred, 'friend')} referred · {formatPaise(r.earnedPaise)} earned
                    </b>
                  </div>
                </div>
              )}
            </div>
          )}
          <p className="sr-only" aria-live="polite">
            {copied ? 'Your code is copied.' : ''}
          </p>

          <p className="rm-ms-h">How it works</p>
          <ol className="rm-p-card rm-ms-list">
            {steps(cafeName, r).map((s, i, all) => (
              <li key={s.key} className="rm-ms-item" data-state="step" data-last={i === all.length - 1 ? '' : undefined}>
                <span className="rm-ms-badge">
                  {s.prop ? (
                    <span className="rm-ms-prop">
                      <Prop3D name={s.prop} fallback={<MS name={s.icon} size={22} fill />} />
                    </span>
                  ) : (
                    <Ic name={s.icon} size={22} fill />
                  )}
                </span>
                <div className="rm-ms-body">
                  <div className="rm-ms-head">
                    <h3>{s.title}</h3>
                    <span className="rm-ms-chip" data-kind={s.hot ? 'here' : 'ahead'}>
                      {s.chip}
                    </span>
                  </div>
                  <p className="rm-ms-gives">{s.gives}</p>
                  <details className="rm-ms-rules" open={s.hot || undefined}>
                    <summary>
                      {s.fold}
                      <Ic name="expand_more" size={18} />
                    </summary>
                    <ul>
                      {s.rules.map((rule) => (
                        <li key={rule}>{rule}</li>
                      ))}
                    </ul>
                  </details>
                </div>
              </li>
            ))}
          </ol>

          {r ? (
            <button type="button" className="rm-p-btn" onClick={onShare}>
              <Ic name="share" size={20} />
              Share your code
            </button>
          ) : (
            <div className="rm-p-actions">
              <Link className="rm-p-btn" href={loginHref}>
                <Ic name="login" size={20} />
                Log in to get your code
              </Link>
              <button type="button" className="rm-p-btn rm-p-btn-quiet" onClick={onShare}>
                <Ic name="share" size={20} />
                Share our page
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
