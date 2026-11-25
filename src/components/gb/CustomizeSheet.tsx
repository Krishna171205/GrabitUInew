'use client';

import { useEffect, useMemo, useRef, useState, Children } from 'react';
import Image, { getImageProps } from 'next/image';
import { MS, Veg } from '@/components/gb/kit';
import { inr } from '@/components/gb/format';
import { DRINK_CHIPS, FOOD_CHIPS, NOTE_MAX } from '@/components/gb/LineNote';

import type { GrabbitMenuAddon, GrabbitMenuItem, GrabbitMenuOptionGroup, GrabbitMenuVariation } from '@gradient365/gradient-commons';
import { menuImageSrc } from '@/lib/menu-image';

// Fallback for a combo whose per-component prices can't all be resolved: the cafe-authored
// "(MRP 220)" at the end of the description - a real number, just not one that updates as
// the guest swaps which drink/side they're taking.
function parseMrp(description: string | null): number | null {
  const m = description?.match(/\(mrp\s*[:.]?\s*(\d+)\)/i);
  return m ? Number(m[1]) : null;
}

// A combo option is sometimes typed slightly differently than the standalone item it
// actually is (confirmed against the printed menu, not guessed) - name-match first, fall
// back to this short, explicit list rather than fuzzy-matching every combo site-wide.
const OPTION_NAME_ALIASES: Record<string, string> = {
  'spicy potato wrap': 'hot spiced potato wrap',
};

// A combo side sometimes isn't sold as its own menu item at all - "Classic Fries (small)"
// is a smaller portion than the standalone "French Fries" (₹130), not the same item at a
// different name, so it can't alias there. Price confirmed directly by the cafe.
const KNOWN_OPTION_PRICES: Record<string, number> = {
  'classic fries (small)': 70,
};

export interface CustomizeSelection {
  variation?: { id: number; name: string; price: number };
  options: { id: number; name: string; price: number }[];
  addons: { id: number; name: string; price: number }[];
  quantity: number;
  /** Cooking request typed or tapped in on this sheet. Absent when the box is off or empty. */
  notes?: string;
}

interface Props {
  item: GrabbitMenuItem;
  variations: GrabbitMenuVariation[];
  groups: GrabbitMenuOptionGroup[];
  /** Legacy subcategory add-ons, authored in Grabit rather than pushed from Omega. */
  addons: GrabbitMenuAddon[];
  /** Full live menu, for looking up what a bundled combo option costs on its own. */
  items: GrabbitMenuItem[];
  /** Grid pages grey out under `filter: grayscale(1)` while the cafe is closed; this sheet
      renders outside that filtered subtree (filter breaks position:fixed descendants), so
      it needs the same treatment applied directly or it's the one thing left in colour. */
  cafeOpen: boolean;
  /** Picks the cafe's own no-photo placeholder, when it has one. */
  cafeSlug?: string;
  /** Show the cooking request box (the cafe's cooking_request_enabled flag). */
  cookingRequest?: boolean;
  onClose: () => void;
  onAdd: (selection: CustomizeSelection) => void;
  /** Laptop dialog only: jump to another dish from the same section without closing. */
  onPick?: (item: GrabbitMenuItem) => void;
  /** Reached by onPick: the dialog is already on screen, so skip its entrance animation. */
  swapped?: boolean;
}

/** One pickable row, whatever section it belongs to. */
interface Choice {
  id: number;
  name: string;
  /** "x2" for a collapsed multi-unit row - rendered bigger/bolder than name, not inline text. */
  qtyLabel?: string;
  /** What the row costs: absolute for a variation, a delta for an extra. */
  priceLabel: string;
  selected: boolean;
  onSelect: () => void;
}

export function CustomizeSheet({ item, variations, groups, addons, items, cafeOpen, cafeSlug, cookingRequest, onClose, onAdd, onPick, swapped }: Props) {
  // An item with variations has no meaningful "plain" price, so the first one is the
  // opening position - same as every aggregator sheet, and the guest can move off it.
  const [variationId, setVariationId] = useState<number | null>(variations[0]?.id ?? null);
  // A group whose minimum equals its whole option count isn't a real decision - every
  // option in it is mandatory (one item required with one option to fill it, or a combo
  // that always includes two of the same drink as two option rows), so pre-pick all of
  // them instead of making the guest tap through a "choice" that was never optional.
  const [optionIds, setOptionIds] = useState<Set<number>>(() => new Set(
    groups.filter(g => g.min_select > 0 && g.min_select === g.options.length)
      .flatMap(g => g.options.map(o => o.id)),
  ));
  // How many of each addon, not just whether it's picked - "two Dips" is a real,
  // different order from "one Dip". Zero/absent means not picked; Map, not an
  // object, so a numeric addon id never collides with a JS object property name.
  const [addonQty, setAddonQty] = useState<Map<number, number>>(new Map());
  const [quantity, setQuantity] = useState(1);
  const [note, setNote] = useState('');

  const priceByName = useMemo(
    () => new Map(items.filter(i => i.id !== item.id).map(i => [i.name.toLowerCase().trim(), i.price])),
    [items, item.id],
  );
  function standalonePrice(name: string): number | null {
    const key = name.toLowerCase().trim();
    return priceByName.get(key) ?? priceByName.get(OPTION_NAME_ALIASES[key] ?? '') ?? KNOWN_OPTION_PRICES[key] ?? null;
  }

  // A "bundle" group swaps in a whole separate item (this wrap, or that drink) at no extra
  // charge - every option price_delta is 0, and it's required, unlike a real add-on group
  // ("extra cheese +20") where price_delta reflects money actually changing hands. Only
  // bundle groups have a meaningful standalone value to show or sum.
  const bundleGroups = variations.length === 0
    ? groups.filter(g => g.min_select > 0 && g.options.every(o => o.price_delta === 0))
    : [];
  // Sums every selected option in the group, not just one: a combo that bundles two of
  // the same drink as two option rows (both selected, both mandatory) needs both drinks'
  // standalone prices counted toward the crossed-out total, not only the first.
  const selectedBundlePrices = bundleGroups.map(g => {
    const selected = g.options.filter(o => optionIds.has(o.id));
    if (selected.length === 0) return null;
    const prices = selected.map(o => standalonePrice(o.name));
    return prices.every((p): p is number => p !== null) ? prices.reduce((s, p) => s + p, 0) : null;
  });
  const itemizedTotal = bundleGroups.length > 0 && selectedBundlePrices.every((p): p is number => p !== null)
    ? selectedBundlePrices.reduce((s, p) => s + p, 0)
    : null;

  const staticMrp = parseMrp(item.description);
  const mrp = itemizedTotal ?? staticMrp;
  const showMrp = mrp !== null && mrp > item.price;
  const cleanDescription = staticMrp !== null
    ? item.description!.replace(/\s*\(mrp\s*[:.]?\s*\d+\)/i, '').trim()
    : item.description;

  const variation = variations.find(v => v.id === variationId) ?? null;
  const basePrice = variation ? variation.price : item.price;

  const chosenOptions = useMemo(
    () => groups.flatMap(g => g.options.filter(o => optionIds.has(o.id))),
    [groups, optionIds],
  );
  // Expanded, not deduped: two Dips becomes two entries with the same id, which is
  // exactly what the cart line and the order backend already expect (see
  // grabitui#checkbox-fill-color / preorderservice#feat/repeatable-addons -
  // addonIdsOrEmpty() stopped collapsing repeats for this reason).
  const chosenAddons = useMemo(
    () => addons.flatMap(a => Array(addonQty.get(a.id) ?? 0).fill(a)),
    [addons, addonQty],
  );

  const extrasTotal =
    chosenOptions.reduce((s, o) => s + o.price_delta, 0) + chosenAddons.reduce((s, a) => s + a.price, 0);
  const lineTotal = (basePrice + extrasTotal) * quantity;

  // The same rule the server enforces on order creation: an unmet group is the one thing
  // that can make this item unorderable, so say which group instead of failing at checkout.
  const unmetGroup = groups.find(
    g => g.min_select > 0 && g.options.filter(o => optionIds.has(o.id)).length < g.min_select,
  );

  function toggleOption(group: GrabbitMenuOptionGroup, optionId: number) {
    setOptionIds(prev => {
      const next = new Set(prev);
      if (next.has(optionId)) {
        next.delete(optionId);
        return next;
      }
      const inGroup = group.options.filter(o => next.has(o.id));
      // A full group swaps rather than refuses: tapping a third topping on a "pick 2" group
      // silently doing nothing reads as a broken button.
      if (inGroup.length >= group.max_select) next.delete(inGroup[0].id);
      next.add(optionId);
      return next;
    });
  }

  const section = item.subcategory_name || item.category;
  const more = useMemo(
    () => items.filter(i => i.id !== item.id && i.is_available && (i.subcategory_name || i.category) === section).slice(0, 4),
    [items, item.id, section],
  );

  // Warm the browser cache with the photos a click on "More in ..." will show, using the same
  // srcset the hero asks for, so the swap paints a decoded image instead of an empty pane.
  useEffect(() => {
    if (!onPick || !window.matchMedia('(min-width: 860px)').matches) return;
    for (const m of more) {
      const { props } = getImageProps({ src: menuImageSrc(m.image_url, cafeSlug), alt: '', fill: true, sizes: '(min-width: 860px) 520px, 448px' });
      const img = new window.Image();
      img.sizes = props.sizes ?? '';
      img.srcset = props.srcSet ?? '';
      img.src = props.src;
    }
  }, [more, onPick, cafeSlug]);

  return (
    <div className={`gb-scrim-in gb-sheet-scrim${swapped ? ' gb-sheet-swap' : ''}`} style={S.scrim} onClick={onClose}>
      <div className="gb-sheet-in gb-sheet-card" style={{ ...S.sheet, filter: cafeOpen ? 'none' : 'grayscale(1)' }} onClick={e => e.stopPropagation()}>
        <div className="gb-sheet-body" style={S.body}>
          <div className="gb-sheet-hero" style={S.hero}>
            <Image
              src={menuImageSrc(item.image_url, cafeSlug)}
              alt=""
              fill
              loading="eager"
              sizes="(min-width: 860px) 520px, 448px"
              style={{ objectFit: 'cover' }}
            />
            <button onClick={onClose} aria-label="Close" className="gb-press" style={S.heroClose}>
              <MS name="close" size={18} />
            </button>
          </div>

          <div className="gb-sheet-content" style={S.contentWrap}>
            <div>
              <div style={S.nameRow}>
                <Veg veg={item.is_veg} />
                <span style={S.name}>{item.name}</span>
              </div>
              {!showMrp && <div className="gb-sheet-price">{inr(item.price)}</div>}
              {showMrp && (
                <div style={S.mrpRow}>
                  <span style={S.mrpStrike}>{inr(mrp!)}</span>
                  <span style={S.mrpNow}>{inr(item.price)}</span>
                  <span style={S.mrpSaved}>{Math.round((1 - item.price / mrp!) * 100)}% OFF</span>
                </div>
              )}
              {item.is_bestseller && (
                <div style={S.bestseller}>
                  <MS name="local_fire_department" size={12} fill color="#FFD27A" />
                  BESTSELLER
                </div>
              )}
              {cleanDescription && <div className="gb-sheet-desc" style={S.description}>{cleanDescription}</div>}
            </div>

            {onPick && more.length > 0 && (
              <div className="gb-sheet-more">
                <div className="gb-sheet-more-title">More in {section}</div>
                {more.map(m => (
                  <button key={m.id} type="button" className="gb-sheet-more-row" onClick={() => onPick(m)}>
                    <span className="gb-sheet-more-thumb">
                      <Image src={menuImageSrc(m.image_url, cafeSlug)} alt="" fill sizes="56px" style={{ objectFit: 'cover' }} />
                    </span>
                    <span className="gb-sheet-more-name">{m.name}</span>
                    <span className="gb-sheet-more-price">{inr(m.price)}</span>
                  </button>
                ))}
              </div>
            )}

            {variations.length > 0 && (
            <Section title="Customized" rule="Select any 1">
              {variations.map(v => (
                <Row
                  key={v.id}
                  choice={{
                    id: v.id,
                    name: v.name,
                    priceLabel: inr(v.price),
                    selected: v.id === variationId,
                    onSelect: () => setVariationId(v.id),
                  }}
                  veg={item.is_veg}
                  single
                />
              ))}
            </Section>
          )}

          {groups.map((g, i) => {
            const isBundleGroup = bundleGroups.includes(g);
            // Every option in the group is mandatory when the minimum equals the option
            // count - one option to fill one required slot, or a combo bundling two of the
            // same drink as two option rows, both always included. Nothing to contrast a
            // non-bundle price against either ("Free" implies a paid alternative that
            // doesn't exist here). A bundle group's standalone value is still worth showing
            // even when fully mandatory, though: "this wrap alone is worth ₹130" is real
            // info the crossed-out total is built from.
            const allRequired = g.min_select > 0 && g.min_select === g.options.length;
            // A fully-mandatory group bundling 2+ of the identically-named option (the
            // only way to represent "2x the same drink" - see optionIds above) reads as
            // one line with a count, not the same name repeated once per unit.
            // Non-mandatory groups never collapse this way: a real choice between two
            // options that happen to share a name must stay two tappable rows.
            const displayOptions = allRequired
              ? Object.values(
                  g.options.reduce((byName, o) => {
                    (byName[o.name] ??= []).push(o);
                    return byName;
                  }, {} as Record<string, typeof g.options>),
                )
              : g.options.map(o => [o]);
            return (
              <Section
                key={g.id}
                title={g.name}
                // Nothing to "select any N" of when every option is mandatory - there's no
                // choice being offered, so the instruction has no real referent.
                // A cap at or above the option count (the cafe set "no limit") can never bind, so
                // "Select upto 99" would only be noise; a lone optional option keeps its line.
                rule={allRequired || (g.min_select === 0 && g.options.length > 1 && g.max_select >= g.options.length)
                  ? ''
                  : (g.min_select > 0 ? `Choose ${g.min_select}` : `Choose up to ${g.max_select} item${g.max_select > 1 ? 's' : ''}`)}
              >
                {displayOptions.map(units => {
                  const [o] = units;
                  const bundlePrice = isBundleGroup
                    ? units.reduce((s, u) => s + (standalonePrice(u.name) ?? 0), 0)
                    : null;
                  const priceLabel = isBundleGroup
                    ? (bundlePrice !== null && units.every(u => standalonePrice(u.name) !== null) ? inr(bundlePrice) : '')
                    : (allRequired ? '' : (o.price_delta > 0 ? `+ ${inr(o.price_delta)}` : ''));
                  return (
                    <Row
                      key={units.map(u => u.id).join('-')}
                      choice={{
                        id: o.id,
                        name: o.name,
                        qtyLabel: units.length > 1 ? `×${units.length}` : undefined,
                        priceLabel,
                        selected: units.every(u => optionIds.has(u.id)),
                        onSelect: () => toggleOption(g, o.id),
                      }}
                      veg={o.is_veg ?? item.is_veg}
                      // A locked row reads as "settled, not a toggle" - the same
                      // ring-and-dot every other included-by-default choice already
                      // uses (a bundle group's sole option), not the pick-some-of-many
                      // checkbox square, regardless of how many mandatory options the
                      // group actually has.
                      single={g.max_select === 1 || allRequired}
                      // Nothing to decide, so nothing to untick: the pre-pick above is
                      // permanent, not a starting position a tap can undo into an unmet
                      // group with no visible way back in.
                      locked={allRequired}
                    />
                  );
                })}
              </Section>
            );
          })}

          {cookingRequest && (
            <CookingRequest note={note} onChange={setNote} chips={item.category === 'drinks' ? DRINK_CHIPS : FOOD_CHIPS} />
          )}

          {addons.length > 0 && (
            <Section title={`Add on for ${section}`} rule="Add as many as you like">
              {addons.map(a => (
                <AddonRow
                  key={a.id}
                  name={a.name}
                  price={a.price}
                  qty={addonQty.get(a.id) ?? 0}
                  veg={item.is_veg}
                  onChange={next =>
                    setAddonQty(prev => {
                      const map = new Map(prev);
                      if (next <= 0) map.delete(a.id); else map.set(a.id, next);
                      return map;
                    })
                  }
                />
              ))}
            </Section>
          )}
          </div>
        </div>

        <footer className="gb-sheet-footer" style={S.footer}>
          <div style={S.stepper}>
            <button onClick={() => setQuantity(q => Math.max(1, q - 1))} aria-label="Reduce quantity" style={S.stepBtn}>
              <MS name="remove" size={19} />
            </button>
            <span style={S.stepCount}>{quantity}</span>
            <button onClick={() => setQuantity(q => Math.min(99, q + 1))} aria-label="Increase quantity" style={S.stepBtn}>
              <MS name="add" size={19} />
            </button>
          </div>
          <button
            className="gb-press"
            onClick={() =>
              onAdd({
                variation: variation ? { id: variation.id, name: variation.name, price: variation.price } : undefined,
                options: chosenOptions.map(o => ({ id: o.id, name: o.name, price: o.price_delta })),
                addons: chosenAddons.map(a => ({ id: a.id, name: a.name, price: a.price })),
                quantity,
                notes: note.trim() || undefined,
              })
            }
            disabled={!!unmetGroup}
            style={{ ...S.cta, ...(unmetGroup ? S.ctaOff : null) }}
          >
            {unmetGroup ? (
              <span>Choose from {unmetGroup.name}</span>
            ) : (
              <>
                <span>Add Item</span>
                <span style={S.ctaDivider} />
                <span style={S.ctaTotal}>{inr(lineTotal)}</span>
              </>
            )}
          </button>
        </footer>
      </div>
    </div>
  );
}

/**
 * A titled card of choices. The grouping is what keeps four variations, two add-on groups
 * and the extras from reading as one undifferentiated column.
 */
/**
 * The cooking request: free text plus a row of quick chips that scrolls sideways. Tapping a
 * chip adds its words to the box (tapping again takes them out), so a customer can combine
 * "Extra strong" and "No sugar" without typing. Chips are by dish type: a coffee cannot lose
 * its cabbage.
 */
function CookingRequest({ note, onChange, chips }: {
  note: string;
  onChange: (next: string) => void;
  chips: string[];
}) {
  // The chip row scrolls sideways; fades and arrows at the edges say so, so a half-cut chip never looks like a bug.
  const rail = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState({ left: false, right: false });
  useEffect(() => {
    const el = rail.current;
    if (!el) return;
    const check = () => setEdge({ left: el.scrollLeft > 4, right: el.scrollLeft + el.clientWidth < el.scrollWidth - 4 });
    check();
    el.addEventListener('scroll', check, { passive: true });
    window.addEventListener('resize', check);
    return () => { el.removeEventListener('scroll', check); window.removeEventListener('resize', check); };
  }, [chips.length]);
  const nudge = (dir: 1 | -1) => {
    const el = rail.current;
    if (!el) return;
    const from = el.scrollLeft;
    const to = Math.max(0, Math.min(el.scrollWidth - el.clientWidth, from + dir * Math.max(120, el.clientWidth * 0.7)));
    el.scrollTo({ left: to, behavior: 'smooth' });
    // Some browsers drop a smooth scroll that follows another straight away: if nothing moved, just go there.
    window.setTimeout(() => { if (Math.abs(el.scrollLeft - from) < 1) el.scrollLeft = to; }, 450);
  };
  const arrow = (side: 'left' | 'right'): React.CSSProperties => ({
    position: 'absolute', top: 0, bottom: 2, [side]: -2, width: 44, border: 0, padding: 0, cursor: 'pointer',
    display: 'flex', alignItems: 'center', justifyContent: side === 'left' ? 'flex-start' : 'flex-end',
    background: `linear-gradient(${side === 'left' ? '90deg' : '270deg'}, var(--gb-sheet-group, #F4F4F5) 40%, rgba(244,244,245,0))`,
  });
  const arrowDisc: React.CSSProperties = { width: 28, height: 28, borderRadius: '50%', background: '#fff', boxShadow: '0 1px 6px rgba(0,0,0,.25)', display: 'grid', placeItems: 'center', color: C.ink };
  const parts = note.split(',').map(s => s.trim()).filter(Boolean);
  function toggle(chip: string) {
    const next = parts.includes(chip) ? parts.filter(p => p !== chip) : [...parts, chip];
    const joined = next.join(', ');
    if (joined.length <= NOTE_MAX) onChange(joined);
  }
  return (
    <section>
      <div style={S.sectionHead}>
        <div style={S.sectionTitle}>Add a cooking request (optional)</div>
      </div>
      <div style={{ ...S.card, padding: 14 }}>
        <div style={{ fontSize: 12.5, color: C.sub, lineHeight: 1.4, marginBottom: 10 }}>
          The restaurant will try its best to fulfil your requests. However, refunds or cancellations related to such requests won&apos;t be possible.
        </div>
        <div style={{ position: 'relative' }}>
          <textarea
            value={note}
            onChange={e => onChange(e.target.value.slice(0, NOTE_MAX))}
            placeholder="e.g. Don't make it too spicy"
            rows={3}
            maxLength={NOTE_MAX}
            style={{ width: '100%', boxSizing: 'border-box', resize: 'none', border: `1px solid ${C.line}`, borderRadius: 12, padding: '10px 12px 22px', font: 'inherit', fontSize: 14, color: C.ink, background: C.page, outline: 'none' }}
          />
          <span style={{ position: 'absolute', right: 10, bottom: 6, fontSize: 11, color: C.sub }}>{NOTE_MAX - note.length}</span>
        </div>
        <div style={{ position: 'relative', marginTop: 10 }}>
        <div ref={rail} style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 2, scrollbarWidth: 'none' }}>
          {chips.map(chip => {
            const on = parts.includes(chip);
            return (
              <button
                key={chip}
                type="button"
                onClick={() => toggle(chip)}
                aria-pressed={on}
                style={{ flex: 'none', whiteSpace: 'nowrap', cursor: 'pointer', font: 'inherit', fontSize: 13, fontWeight: 600, padding: '7px 13px', borderRadius: 999, border: `1px solid ${on ? 'var(--gb-primary)' : `var(--gb-sheet-chip-line, ${C.line})`}`, background: on ? 'var(--gb-primary-soft)' : 'var(--gb-sheet-chip, #fff)', color: C.ink }}
              >
                {chip}
              </button>
            );
          })}
        </div>
        {edge.left && <button type="button" aria-label="Scroll chips left" onClick={() => nudge(-1)} style={arrow('left')}><span style={arrowDisc}><MS name="chevron_left" size={20} /></span></button>}
        {edge.right && <button type="button" aria-label="Scroll chips right" onClick={() => nudge(1)} style={arrow('right')}><span style={arrowDisc}><MS name="chevron_right" size={20} /></span></button>}
        </div>
      </div>
    </section>
  );
}

function Section({ title, rule, children }: {
  title: string;
  rule: string;
  children: React.ReactNode;
}) {
  return (
    <section>
      <div style={S.sectionHead}>
        <div style={S.sectionTitle}>{title}</div>
        {rule && <div style={S.rule}>{rule}</div>}
      </div>
      <div style={S.card}>
        {Children.toArray(children).map((c, i) => (
          <div key={i} style={i ? { borderTop: `1px solid ${C.groupLine}` } : undefined}>{c}</div>
        ))}
      </div>
    </section>
  );
}

/**
 * Native input kept for keyboard and screen readers, visually replaced by a marigold
 * control - the browser default was the one piece of stock chrome in a custom app.
 *
 * `locked` renders the same row with the control permanently on and no way to tap it -
 * for a group that is really just "this is what's included," not a decision, ticking it
 * off should never be possible in the first place.
 */
function Row({ choice, veg, single, locked }: { choice: Choice; veg?: boolean | null; single?: boolean; locked?: boolean }) {
  const { name, qtyLabel, priceLabel, selected, onSelect } = choice;
  const Tag = locked ? 'div' : 'label';
  return (
    <Tag style={locked ? { ...S.row, cursor: 'default' } : S.row}>
      {/* onClick, not onChange: a browser never fires change on re-clicking a radio
          that's already checked, so a deselectable single-pick group (max_select 1,
          min_select 0 - "select upto 1") would look ignored on the second tap.
          onChange is still wired, as a no-op, only to satisfy React's controlled-input
          warning - onClick is the single source of truth here. */}
      {!locked && <input type={single ? 'radio' : 'checkbox'} checked={selected} onClick={onSelect} onChange={() => {}} style={S.srOnly} />}
      <Veg veg={veg === false ? false : null} />
      <span style={S.rowName}>
        {name}
        {qtyLabel && <span style={S.rowQty}>{qtyLabel}</span>}
      </span>
      {priceLabel && (
        <span style={S.rowPrice}>{priceLabel}</span>
      )}
      {/* Thumb reaches the control last, so it sits on the edge it is tapped from.
          A radio's "on" state is a red ring with a red dot (deliberately a white
          gap, see S.controlOn's comment) - the dot itself carries the colour. A
          checkbox's "on" state is a white check glyph, which needs the box filled
          with colour behind it or it's invisible on the white card background
          (which is exactly what was happening: the border went red on tap, the
          box stayed white, the white check drew on white and nobody could tell
          anything had been selected). */}
      <span
        aria-hidden
        style={{
          ...S.control,
          borderRadius: single ? 999 : 6,
          ...((locked || selected) ? (single ? S.controlOn : S.controlOnChecked) : null),
        }}
      >
        {(locked || selected) && (single
          ? <span style={S.dot} />
          : <MS name="check" size={13} color="var(--gb-on-primary)" />)}
      </span>
    </Tag>
  );
}

/**
 * An addon row, unlike every other row in this sheet, isn't a pick-once choice - "how
 * many Dips" is a real, orderable quantity (see chosenAddons above, and
 * preorderservice's addonIdsOrEmpty()). A tap-to-check box can't express that, so this
 * is its own control: a "+" that turns into a stepper once at least one is added,
 * matching the footer's own quantity stepper.
 *
 * ponytail: capped at 10 client-side as a sane fat-finger guard, not a business rule -
 * the backend enforces nothing here (same as it doesn't cap option/addon list length
 * elsewhere). Raise it if a cafe ever has a legitimate reason to sell more per line.
 */
const MAX_ADDON_QTY = 10;

function AddonRow({ name, price, qty, veg, onChange }: {
  name: string; price: number; qty: number; veg?: boolean | null; onChange: (next: number) => void;
}) {
  return (
    <div style={S.row}>
      <Veg veg={veg} />
      <span style={S.rowName}>{name}</span>
      <span style={S.rowPrice}>+ {inr(price)}</span>
      {qty === 0 ? (
        // At rest this looks exactly like any other row's unticked checkbox - the
        // stepper is a reveal, not the default state, so a first-time glance still
        // reads "tick to add" the same way every other Extras row does.
        <button
          type="button"
          aria-label={`Add ${name}`}
          onClick={() => onChange(1)}
          style={{ ...S.control, borderRadius: 6, padding: 0 }}
        />
      ) : (
        <div style={S.addonStepper}>
          <button type="button" aria-label={`Remove one ${name}`} onClick={() => onChange(qty - 1)} style={S.addonStepBtn}>
            <MS name="remove" size={14} />
          </button>
          <span style={S.addonStepCount}>{qty}</span>
          <button
            type="button"
            aria-label={`Add one more ${name}`}
            onClick={() => onChange(Math.min(MAX_ADDON_QTY, qty + 1))}
            disabled={qty >= MAX_ADDON_QTY}
            style={{ ...S.addonStepBtn, ...(qty >= MAX_ADDON_QTY ? S.addonStepBtnOff : null) }}
          >
            <MS name="add" size={14} />
          </button>
        </div>
      )}
    </div>
  );
}

/**
 * Measured off the reference screenshot rather than derived from our tokens: the ask was an
 * exact copy of that sheet, so the greys, the green button and the red selection are its
 * palette, not Grabit's marigold and ink. Swapping back is a change to this block alone.
 */
const C = {
  scrim: 'rgba(0,0,0,.45)',
  page: 'var(--gb-sheet-page, #F0F0F5)',        // sheet body behind the cards
  card: 'var(--gb-sheet-card, #FFFFFF)',
  group: 'var(--gb-sheet-group, #F4F4F5)',     // the grey card an option group sits in (District's secondary surface)
  groupLine: 'rgba(0,0,0,.08)',
  ink: '#1C1C1C',         // titles and option names
  sub: '#7E808C',         // "Select any 1"
  strike: '#9C9C9C',
  line: 'var(--gb-sheet-line, #E2E2E7)',
  pick: 'var(--gb-pick, #EF4F5F)',        // selected radio
  pickOff: '#8F8F97',     // unselected radio / checkbox rim
  // Add Item is ours, not the reference's green: it is the same marigold as every other
  // add-to-cart in the app, so the one button that commits money stays on brand.
  go: 'var(--gb-primary)',
  goInk: 'var(--gb-on-primary)',
  goOff: '#D9DADE',
  step: '#267E3E',        // stepper glyphs
};

const S: Record<string, React.CSSProperties> = {
  scrim: {
    position: 'fixed', inset: 0, zIndex: 50, background: C.scrim,
    display: 'flex', alignItems: 'flex-end', justifyContent: 'center',
  },
  sheet: {
    width: '100%', maxWidth: 448, maxHeight: '92vh', display: 'flex', flexDirection: 'column',
    background: C.page, borderRadius: '20px 20px 0 0',
    // clip, not hidden: hidden still lets the browser scroll this box programmatically
    // (focus, scrollIntoView); clip cannot be scrolled at all.
    overflow: 'clip',
  },

  body: { flex: 1, minHeight: 0, overflowY: 'auto', display: 'flex', flexDirection: 'column' },
  // Square, not 4:3: the no-photo fallback illustration (menuImageSrc) is composed for a
  // square object-fit:cover box - a wider/shorter box crops more off the top and cuts its
  // "No image" text off. Matches the aspect every menu card already uses for the same asset.
  hero: { position: 'relative', width: '100%', aspectRatio: '1 / 1', flex: 'none', background: C.page },
  heroClose: {
    position: 'absolute', top: 12, left: 12, width: 32, height: 32, borderRadius: '50%',
    border: 'none', background: 'rgba(0,0,0,.45)', color: '#fff',
    display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
  },
  contentWrap: { padding: '18px 15px 22px', display: 'flex', flexDirection: 'column', gap: 24 },
  nameRow: { display: 'flex', alignItems: 'center', gap: 8 },
  name: { fontSize: 19, fontWeight: 700, color: C.ink, letterSpacing: '-.01em', lineHeight: 1.25 },
  mrpRow: { display: 'flex', alignItems: 'center', gap: 8, marginTop: 6 },
  mrpStrike: { fontSize: 16, fontWeight: 600, color: C.strike, textDecoration: 'line-through', fontVariantNumeric: 'tabular-nums' },
  mrpNow: { fontSize: 19, fontWeight: 800, color: C.ink, fontVariantNumeric: 'tabular-nums' },
  mrpSaved: { fontSize: 14, fontWeight: 800, color: C.step },
  bestseller: {
    display: 'inline-flex', alignItems: 'center', gap: 3, width: 'fit-content', marginTop: 8,
    background: 'rgba(30,22,14,.86)', color: '#FFD27A', fontSize: 10, fontWeight: 800,
    padding: '4px 8px 4px 6px', borderRadius: 999, letterSpacing: 0.3,
  },
  description: { fontSize: 13.5, color: C.sub, lineHeight: 1.5, marginTop: 8 },
  sectionHead: { padding: '0 2px 12px' },
  sectionTitle: { fontSize: 14, fontWeight: 500, color: '#545459' },
  rule: { fontSize: 12, fontWeight: 500, color: '#77777E', marginTop: 4 },
  card: { background: C.group, borderRadius: 16, padding: '0 16px', border: `1px solid ${C.groupLine}` },

  // position: relative anchors the visually-hidden input (srOnly, absolute) inside its own
  // row. Unanchored, its containing block was the fixed scrim, above the scrolling body, so
  // tapping an option made the browser scroll the sheet itself to reach the input and
  // shoved the whole sheet up, leaving a blank gap under the footer.
  row: { position: 'relative', display: 'flex', alignItems: 'center', gap: 13, minHeight: 56, padding: '14px 0', cursor: 'pointer' },
  rowName: { flex: 1, minWidth: 0, fontSize: 15, fontWeight: 400, color: C.ink, lineHeight: 1.35 },
  // Bigger and bolder than the name it follows - a unit count is the one number on
  // this row that changes what the guest is actually getting, not decoration.
  rowQty: { fontSize: 17, fontWeight: 800, color: C.ink, marginLeft: 6 },
  rowPrice: { fontSize: 14, fontWeight: 400, color: C.ink, flex: 'none', fontVariantNumeric: 'tabular-nums' },
  // Ring, not a filled dot: the reference keeps a white gap between rim and centre.
  control: {
    width: 20, height: 20, flex: 'none', border: `1.5px solid ${C.pickOff}`, background: C.card,
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    transition: 'border-color 140ms ease',
  },
  controlOn: { border: `1.5px solid ${C.pick}` },
  // A checkbox's check glyph is white, so its "on" state needs a filled box behind
  // it, unlike the radio ring above.
  controlOnChecked: { border: `1.5px solid ${C.pick}`, background: C.pick },
  dot: { width: 9, height: 9, borderRadius: 999, background: C.pick },
  srOnly: { position: 'absolute', width: 1, height: 1, opacity: 0, pointerEvents: 'none' },

  // Same red the checkbox fills with once picked (C.pick / controlOnChecked) - the
  // stepper is that same "selected" state, just carrying a count instead of a tick.
  addonStepper: {
    display: 'flex', alignItems: 'center', gap: 8, flex: 'none',
    border: `1.5px solid ${C.pick}`, borderRadius: 8, padding: '2px 6px', height: 26,
  },
  addonStepBtn: {
    width: 20, height: 20, border: 'none', background: 'transparent', color: C.pick,
    display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', padding: 0,
  },
  addonStepBtnOff: { color: C.strike, cursor: 'not-allowed' },
  addonStepCount: { minWidth: 14, textAlign: 'center', fontSize: 13, fontWeight: 700, color: C.pick },

  footer: {
    display: 'flex', alignItems: 'center', gap: 11, background: C.card, flex: 'none',
    padding: '10px 15px calc(14px + env(safe-area-inset-bottom))',
  },
  stepper: {
    display: 'flex', alignItems: 'center', border: `1px solid ${C.line}`,
    borderRadius: 9, overflow: 'hidden', flex: 'none', height: 46,
  },
  stepBtn: {
    width: 40, height: 44, color: C.step, border: 'none', background: 'transparent',
    cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
  },
  stepCount: { minWidth: 26, textAlign: 'center', fontSize: 15.5, fontWeight: 700, color: C.step },
  cta: {
    flex: 1, height: 46, borderRadius: 9, border: 'none', background: C.go, color: C.goInk,
    fontSize: 15.5, fontWeight: 700, cursor: 'pointer',
    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10,
  },
  ctaDivider: { width: 1, height: 15, background: 'rgba(36,22,18,.3)', flex: 'none' },
  ctaTotal: { fontSize: 15.5, fontWeight: 700, fontVariantNumeric: 'tabular-nums' },
  ctaOff: { background: C.goOff, color: '#8A8B91', cursor: 'not-allowed' },
};
