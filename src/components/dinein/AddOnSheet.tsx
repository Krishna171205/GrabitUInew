'use client';
/**
 * The add-on sheet: a dish's sizes and add-ons, a coffee chain's own to the measure (the user's pictures, 2027-01-01): no photo,
 * the dish's name over a heavy rule, the sizes, each group of add-ons, and Add Item. The menu app opens it on any dish with
 * something to choose (AppMenu's DishSheet); its cart on a suggestion, and on a line's Customize, with what the line has ticked
 * (cart/page.tsx, through AddOnSheetOver). Also the frame every sheet of the app comes up in.
 */
import { useEffect, useRef, useState, type PointerEvent as RPointerEvent, type ReactNode } from 'react';
import type { GrabbitCartItem, GrabbitMenuItem, GrabbitMenuOptionGroup } from '@gradient365/gradient-commons';
import { inr } from '@/components/gb/format';
import type { CustomizeSelection } from '@/components/gb/CustomizeSheet';
import { isDrink } from '@/lib/menuAddOns';
import type { DishChoices } from '@/lib/menuChoices';
import { useBodyScrollLock } from '@/lib/useBodyScrollLock';
import { APP_SHEET_CSS } from './appSheetStyles';
import { reducedMotion } from './ramyunKit';

/** Words with their rupee sign set apart (.am-rs): the display face has none, and the text face's stand-in runs heavy. */
export const withRupee = (text: string): ReactNode => text.split(/(₹)/).map((part, i) => (part === '₹' ? <span key={i} className="am-rs">₹</span> : part));

/** A takeaway cup on a drink's sizes, each a little taller than the one before (`k`: 0 the smallest, 1 the biggest). */
const CupMark = ({ k }: { k: number }) => (
  <svg className="am-size-cup" viewBox="0 0 18 26" fill="currentColor" fillRule="evenodd" style={{ height: 19.5 + 6 * k }} aria-hidden="true">
    <path d="M4 0h10l2 5h2v3h-1.4L14.9 26H3.1L1.4 8H0V5h2zM5.2 1.8 4 5h10l-1.2-3.2zM3.4 8l.4 4.2h10.4l.4-4.2zM4.5 19.8l.4 4h8.2l.4-4z" />
  </svg>
);

/** A sheet's close mark: a bold capital X. */
const BoldX = () => (
  <svg width="10" height="11" viewBox="0 0 10 11" fill="currentColor" aria-hidden="true">
    <path d="M0 0h3.3L5 3.2 6.7 0H10L6.8 5.4 10 11H6.7L5 7.6 3.3 11H0l3.2-5.6z" />
  </svg>
);

const Tick = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </svg>
);

/** One thing to choose, on a card of its own: a tick box, its name and what it adds to the price. Out of stock, it's greyed and says so. */
function Choice({
  name,
  adds,
  on,
  single,
  out,
  onPick,
}: {
  name: string;
  adds: number;
  on: boolean;
  /** One of its group has to be picked. */
  single?: boolean;
  out?: boolean;
  onPick: () => void;
}) {
  return (
    <button type="button" role={single ? 'radio' : 'checkbox'} aria-checked={on} className="am-opt" disabled={out} onClick={onPick}>
      <span className="am-box">{on && <Tick />}</span>
      <span className="am-opt-t">
        {name}
        {out && <small>(Out Of Stock)</small>}
      </span>
      {adds > 0 && <b>+{withRupee(inr(adds))}</b>}
    </button>
  );
}

/**
 * A sheet up from the bottom over a scrim: tap the scrim, press Escape or drag the sheet down to close it.
 * The page behind holds still.
 */
export function SheetFrame({
  label,
  onClose,
  className = '',
  full,
  children,
}: {
  label: string;
  onClose: () => void;
  className?: string;
  full?: boolean;
  children: ReactNode;
}) {
  useBodyScrollLock(true);
  const sheet = useRef<HTMLDivElement>(null);
  const drag = useRef<{ y: number; dy: number; id: number } | null>(null);
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);
  // Focus moves into the sheet, and back where it was when it closes.
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    sheet.current?.focus({ preventScroll: true });
    return () => before?.focus?.({ preventScroll: true });
  }, []);

  const down = (e: RPointerEvent) => {
    const scroll = sheet.current?.querySelector('.am-sheet-scroll');
    if (full || (scroll && scroll.scrollTop > 0)) return;
    drag.current = { y: e.clientY, dy: 0, id: e.pointerId };
  };
  const move = (e: RPointerEvent) => {
    const d = drag.current;
    const el = sheet.current;
    if (!d || !el || d.id !== e.pointerId) return;
    d.dy = Math.max(0, e.clientY - d.y);
    if (d.dy > 6) {
      el.style.transition = 'none';
      el.style.transform = `translateY(${d.dy}px)`;
    }
  };
  const up = () => {
    const d = drag.current;
    const el = sheet.current;
    drag.current = null;
    if (!d || !el) return;
    el.style.transition = '';
    el.style.transform = '';
    if (d.dy > 110) onClose();
  };

  return (
    <>
      <div className="am-scrim" onClick={onClose} aria-hidden="true" />
      <div
        ref={sheet}
        className={`am-sheet ${className}`}
        data-full={full ? '' : undefined}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
      >
        {!full && <span className="am-grab" aria-hidden="true" />}
        <button type="button" className="am-x" onClick={onClose} aria-label="Close">
          <BoldX />
        </button>
        {children}
      </div>
    </>
  );
}

type Props = {
  dish: Pick<GrabbitMenuItem, 'name' | 'price' | 'category' | 'subcategory_name'>;
  choices: DishChoices;
  /** The line in the cart being changed: its choices come ticked, and the button updates it. */
  line?: Pick<GrabbitCartItem, 'variation' | 'options' | 'addons' | 'quantity'>;
  onDone: (picked: CustomizeSelection, button: HTMLElement | null) => void;
  onClose: () => void;
};

export function AddOnSheet({ dish, choices, line, onDone, onClose }: Props) {
  const { variations, groups, addons } = choices;
  const [variationId, setVariationId] = useState<number | null>(() => (variations.find((v) => v.id === line?.variation?.id) ?? variations[0])?.id ?? null);
  // A group whose every option is required is no choice at all: those come picked.
  const [optionIds, setOptionIds] = useState<Set<number>>(() => {
    const had = new Set(line?.options?.map((o) => o.id));
    const all = (g: GrabbitMenuOptionGroup) => g.min_select > 0 && g.min_select === g.options.length;
    return new Set(groups.flatMap((g) => g.options.filter((o) => all(g) || (had.has(o.id) && o.is_available !== false)).map((o) => o.id)));
  });
  const [addonIds, setAddonIds] = useState<Set<number>>(() => new Set(line?.addons?.map((a) => a.id)));
  const [want, setWant] = useState<number | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const cta = useRef<HTMLButtonElement>(null);

  const variation = variations.find((v) => v.id === variationId) ?? null;
  const options = groups.flatMap((g) => g.options.filter((o) => optionIds.has(o.id)));
  const chosenAddons = addons.filter((a) => addonIds.has(a.id));
  const each =
    (variation ? variation.price : dish.price) + options.reduce((s, o) => s + o.price_delta, 0) + chosenAddons.reduce((s, a) => s + a.price, 0);
  // One at a time: each can be made differently. A line being changed keeps how many it is.
  const quantity = line?.quantity ?? 1;
  const unmet = groups.find((g) => g.min_select > 0 && g.options.filter((o) => optionIds.has(o.id)).length < g.min_select);

  const toggle = (g: GrabbitMenuOptionGroup, id: number) => {
    setWant(null);
    setOptionIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        if (!(g.max_select === 1 && g.min_select > 0)) next.delete(id);
        return next;
      }
      const inGroup = g.options.filter((o) => next.has(o.id));
      // A full group swaps rather than refusing: a third topping on a "pick 2" replaces the first.
      if (inGroup.length >= g.max_select) next.delete(inGroup[0].id);
      next.add(id);
      return next;
    });
  };

  const done = () => {
    if (unmet) {
      setWant(unmet.id);
      scroller.current?.querySelector(`[data-grp="${unmet.id}"]`)?.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'center' });
      return;
    }
    onDone(
      {
        variation: variation ? { id: variation.id, name: variation.name, price: variation.price } : undefined,
        options: options.map((o) => ({ id: o.id, name: o.name, price: o.price_delta })),
        addons: chosenAddons.map((a) => ({ id: a.id, name: a.name, price: a.price })),
        quantity,
      },
      cta.current,
    );
  };

  /** How many of a group to choose: "Choose 1" where something has to be, "Max 1" where it's up to the guest. */
  const rule = (g: GrabbitMenuOptionGroup) => {
    const most = Math.min(g.max_select, g.options.length);
    if (g.min_select > 0) return g.min_select === most ? `Choose ${most}` : `Choose ${g.min_select}–${most}`;
    return `Max ${most}`;
  };

  return (
    <SheetFrame label={dish.name} onClose={onClose} className="am-dish am-pick">
      <div ref={scroller} className="am-sheet-scroll">
        <div className="am-dish-body">
          <h2 className="am-pick-name">{dish.name}</h2>

          {variations.length > 0 && (
            <div className="am-grp" role="radiogroup" aria-label="Size">
              <p className="am-grp-h">Size</p>
              <div className="am-sizes">
                {variations.map((v, i) => (
                  <button key={v.id} type="button" role="radio" aria-checked={v.id === variationId} className="am-size" onClick={() => setVariationId(v.id)}>
                    {isDrink(dish) && <CupMark k={variations.length > 1 ? i / (variations.length - 1) : 1} />}
                    <span>
                      <b>{v.name}</b>
                      {/* The whole price, with a plus, as on the sheet this follows. */}
                      <span>+{withRupee(inr(v.price))}</span>
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {groups.map((g) => {
            const must = g.min_select > 0 && g.max_select === 1;
            return (
              <div key={g.id} className="am-grp" data-grp={g.id} data-want={want === g.id ? '' : undefined} role={must ? 'radiogroup' : 'group'} aria-label={g.name}>
                <p className="am-grp-h">
                  {g.name}
                  <small>{want === g.id ? 'Pick one to continue' : rule(g)}</small>
                </p>
                {g.options.map((o) => (
                  <Choice key={o.id} name={o.name} adds={o.price_delta} on={optionIds.has(o.id)} single={must} out={o.is_available === false} onPick={() => toggle(g, o.id)} />
                ))}
              </div>
            );
          })}

          {addons.length > 0 && (
            <div className="am-grp" role="group" aria-label="Add-ons">
              <p className="am-grp-h">
                Add-ons<small>Optional</small>
              </p>
              {addons.map((a) => (
                <Choice
                  key={a.id}
                  name={a.name}
                  adds={a.price}
                  on={addonIds.has(a.id)}
                  onPick={() =>
                    setAddonIds((p) => {
                      const nx = new Set(p);
                      if (nx.has(a.id)) nx.delete(a.id);
                      else nx.add(a.id);
                      return nx;
                    })
                  }
                />
              ))}
            </div>
          )}
        </div>
      </div>
      <div className="am-dish-foot">
        <button ref={cta} type="button" className="am-cta" onClick={done}>
          {line ? 'Update Item' : 'Add Item'} <i aria-hidden="true">|</i> {withRupee(inr(each * quantity))}
        </button>
      </div>
    </SheetFrame>
  );
}

/** The add-on sheet on a page outside the menu app, whose styles it brings: the cart's. */
export function AddOnSheetOver(props: Props) {
  return (
    <div className="am-over">
      <style>{APP_SHEET_CSS}</style>
      <AddOnSheet {...props} />
    </div>
  );
}
