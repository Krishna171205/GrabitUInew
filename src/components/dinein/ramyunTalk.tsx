'use client';
/**
 * The bunny's speech on the Ramyun House page: a line typed out letter by letter (Said), and the bubble
 * changing over from one line to the next (Swap). Styles: .rm-c-ch and .rm-swap in ramyunStyles.
 */
import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';

/** A line types out at this many ms a character (.rm-c-ch). */
export const TYPE_MS = 26;
/** How long the bunny's mouth moves while a line types out. */
export const talkMs = (line: string) => [...line].length * TYPE_MS + 300;
/** What it says when it's flicked round in a spin (GrabbitMascot's onGrab), in turn. */
export const SPUN = ['Wheee!', 'Again! Again!', 'Whoa… I’m dizzy!'];

const v = (vars: Record<string, string | number>) => vars as CSSProperties;

/**
 * Changes its content over when `k` changes: the old content stays (inert) until it has played its way
 * out, while the new plays its way in, both in the same grid cell so nothing around them moves. `kind`
 * picks the motion (.rm-swap-*); `dir` says which way, 1 forward and -1 back.
 */
export function Swap({
  k,
  dir = 1,
  kind,
  inline = false,
  children,
}: {
  k: string;
  dir?: 1 | -1;
  kind: 'slide' | 'pop' | 'up';
  inline?: boolean;
  children: ReactNode;
}) {
  const [shown, setShown] = useState({ k, node: children, moved: false });
  const [leaving, setLeaving] = useState<{ k: string; node: ReactNode; d: number }[]>([]);
  if (shown.k !== k) {
    const last = shown;
    setLeaving((l) => [...l.filter((x) => x.k !== last.k && x.k !== k), { k: last.k, node: last.node, d: dir }]);
    setShown({ k, node: children, moved: true });
  }
  useEffect(() => {
    if (!leaving.length) return;
    const t = window.setTimeout(() => setLeaving([]), 480);
    return () => window.clearTimeout(t);
  }, [leaving]);

  const Tag = inline ? 'span' : 'div';
  return (
    <Tag className={`rm-swap rm-swap-${kind}`}>
      {leaving.map((l) => (
        <Tag key={`out:${l.k}`} className="rm-swap-out" style={v({ '--d': l.d })} aria-hidden="true" inert>
          {l.node}
        </Tag>
      ))}
      <Tag key={k} className={shown.moved ? 'rm-swap-in' : 'rm-swap-at'} style={v({ '--d': dir })}>
        {children}
      </Tag>
    </Tag>
  );
}

/** A line typed out letter by letter (.rm-c-ch), read whole by screen readers. */
export function Said({ text }: { text: string }) {
  const words = text.split(' ');
  const starts = words.map((_, w) => words.slice(0, w).reduce((n, word) => n + [...word].length, 0));
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {words.map((word, w) => (
          <span key={w}>
            {w > 0 && ' '}
            <span className="rm-c-word">
              {[...word].map((ch, i) => (
                <span key={i} className="rm-c-ch" style={v({ '--c': starts[w] + i })}>
                  {ch}
                </span>
              ))}
            </span>
          </span>
        ))}
      </span>
    </>
  );
}
