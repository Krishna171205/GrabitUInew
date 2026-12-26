'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import type { HotelDish, HotelMenuSection } from '@/content/hotelMenu';
import { formatHours, formatTime, hotelClock, inWindow, type HotelHours } from '@/lib/hotel/hours';
import { MAX_QTY, countOf, dishIndex, inr, lineKey, viewCart } from '@/lib/hotel/order';
import { useHotelStay } from '@/store/hotelStay';
import { HotelIcon } from './HotelIcon';
import { HotelNav } from './HotelNav';
import { useHotel } from './HotelProvider';
import { Sheet, type SheetHandle } from './Sheet';
import { Stepper } from './Stepper';
import { VegMark } from './VegMark';
import { useHydrated, useNow, useStay } from './useStay';
import s from './hotel.module.css';
import d from './dining.module.css';

/** "Served till 11 PM", "Served 6:30–11 AM · order ahead for then", or "Any hour". */
function served(hours: HotelHours, minute: number | null): { open?: boolean; text: string } {
  if (hours === 'always') return { open: true, text: 'Any hour' };
  if (minute === null) return { text: `Served ${formatHours(hours)}` };
  const now = hours.find((window) => inWindow(window, minute));
  return now
    ? { open: true, text: `Served till ${formatTime(now.to)}` }
    : { open: false, text: `Served ${formatHours(hours)} · order ahead for then` };
}

interface AddProps {
  dish: HotelDish;
  count: number;
  onAdd: () => void;
  onSet: (qty: number) => void;
}

/** Add, then − 1 +. A dish with a pick (sweet or salted) adds through its sheet each time. */
function AddControl({ dish, count, onAdd, onSet }: AddProps) {
  if (count > 0 && !dish.choice) return <Stepper small value={count} onChange={onSet} label={dish.name} max={MAX_QTY} />;
  return (
    <button type="button" className={d.add} onClick={onAdd} aria-label={`Add ${dish.name}`}>
      {count > 0 ? <span className={d.addCount}>{count}</span> : <HotelIcon name="plus" />}
      Add
    </button>
  );
}

function DishRow(props: AddProps) {
  const { dish } = props;
  return (
    <li className={d.dish}>
      <div className={d.dishText}>
        <div className={d.dishMarks}>
          <VegMark diet={dish.diet} />
          {dish.tag && <span className={d.tag}>{dish.tag}</span>}
        </div>
        <h3 className={d.dishName}>{dish.name}</h3>
        <p className={d.dishPrice}>{inr(dish.price)}</p>
        {dish.detail && <p className={d.dishDetail}>{dish.detail}</p>}
        {dish.choice && <p className={d.dishPick}>{dish.choice.options.join(' · ')}</p>}
      </div>
      <div className={dish.photo ? d.dishSide : `${d.dishSide} ${d.dishSideBare}`}>
        {dish.photo && (
          <img
            className={d.dishImg}
            src={dish.photo.src}
            alt=""
            width={dish.photo.w}
            height={dish.photo.h}
            loading="lazy"
            decoding="async"
          />
        )}
        <AddControl {...props} />
      </div>
    </li>
  );
}

function PickCard({ section, minute, ...props }: AddProps & { section: HotelMenuSection; minute: number | null }) {
  const { dish } = props;
  const when = served(section.hours, minute);
  return (
    <article className={d.pick}>
      <div className={d.pickMedia}>
        {dish.photo && (
          <img src={dish.photo.src} alt="" width={dish.photo.w} height={dish.photo.h} loading="lazy" decoding="async" />
        )}
        <span className={d.pickMark}>
          <VegMark diet={dish.diet} />
        </span>
      </div>
      <h3 className={d.pickName}>{dish.name}</h3>
      <p className={d.pickMeta}>
        {inr(dish.price)}
        {when.open === false && section.hours !== 'always' && (
          <span>
            {' '}
            · {section.name}, {formatHours(section.hours)}
          </span>
        )}
      </p>
      <AddControl {...props} />
    </article>
  );
}

function ChoiceForm({ dish, onPick }: { dish: HotelDish; onPick: (option: string) => void }) {
  const options = dish.choice?.options ?? [];
  const [pick, setPick] = useState(options[0] ?? '');
  function add(event: FormEvent) {
    event.preventDefault();
    if (pick) onPick(pick);
  }
  return (
    <form className={s.form} onSubmit={add}>
      <fieldset className={s.fieldset}>
        <legend className={s.fieldLabel}>{dish.choice?.label}</legend>
        <div className={d.radios}>
          {options.map((option) => (
            <label key={option} className={d.radio}>
              <input type="radio" name="pick" value={option} checked={pick === option} onChange={() => setPick(option)} />
              <span>{option}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <button type="submit" className={s.primary}>
        Add to cart · {inr(dish.price)}
      </button>
    </form>
  );
}

/** The in-room menu: courses, what the kitchen serves at this hour, and a cart that follows along. */
export function DiningMenu() {
  const { hotel, base } = useHotel();
  const menu = hotel.menu;
  const stay = useStay(hotel.slug);
  const hydrated = useHydrated();
  const addDish = useHotelStay((state) => state.addDish);
  const setLine = useHotelStay((state) => state.setLine);
  const now = useNow(60_000);
  const minute = now === null ? null : hotelClock(now, hotel.timeZone).minutes;
  const [vegOnly, setVegOnly] = useState(false);
  const [choosing, setChoosing] = useState<HotelDish | null>(null);
  const [chooseKey, setChooseKey] = useState(0);
  const sheet = useRef<SheetHandle>(null);
  const index = useMemo(() => (menu ? dishIndex(menu) : null), [menu]);

  useEffect(() => {
    if (choosing) sheet.current?.open();
  }, [choosing, chooseKey]);

  if (!menu || !index) return null;
  const cart = hydrated ? stay.cart : [];
  const view = viewCart(cart, menu);
  const keep = (dish: HotelDish) => !vegOnly || dish.diet === 'veg';
  const sections = menu.sections
    .map((section) => ({ section, dishes: section.dishes.filter(keep) }))
    .filter((group) => group.dishes.length > 0);
  const picks = menu.picks.flatMap((id) => {
    const entry = index.get(id);
    return entry && keep(entry.dish) ? [entry] : [];
  });
  const props = (dish: HotelDish): AddProps => ({
    dish,
    count: countOf(cart, dish.id),
    onAdd: () => {
      if (!dish.choice) return addDish(hotel.slug, dish.id);
      setChoosing(dish);
      setChooseKey((n) => n + 1);
    },
    onSet: (qty) => setLine(hotel.slug, lineKey(dish.id), qty),
  });

  return (
    <div className={d.menu}>
      <div className={d.menuHead}>
        <p className={d.menuFacts}>
          <span>
            <HotelIcon name="clock" />
            Open 24 hours
          </span>
          <span>
            <HotelIcon name="cloche" />
            {menu.eta[0]}–{menu.eta[1]} min to your door
          </span>
        </p>
        <p className={d.menuSmall}>
          Prices in rupees, before {Math.round(menu.tax.rate * 100)}% {menu.tax.label}.
          {hotel.mock && ' A sample menu, for a sample hotel.'}
        </p>
        <label className={d.vegSwitch}>
          <input type="checkbox" role="switch" checked={vegOnly} onChange={(event) => setVegOnly(event.target.checked)} />
          <span className={d.switchTrack} aria-hidden="true" />
          <VegMark diet="veg" />
          Veg only
        </label>
      </div>

      <HotelNav label="Menu" items={sections.map(({ section }) => ({ id: section.id, label: section.name }))} />

      {picks.length > 0 && (
        <section className={d.picks} aria-labelledby="picks-title">
          <h2 id="picks-title" className={d.picksTitle}>
            {hotel.city} favourites
          </h2>
          <ul className={d.pickRow}>
            {picks.map(({ dish, section }) => (
              <li key={dish.id}>
                <PickCard {...props(dish)} section={section} minute={minute} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {sections.map(({ section, dishes }) => {
        const when = served(section.hours, minute);
        return (
          <section key={section.id} id={section.id} className={d.section} aria-labelledby={`${section.id}-title`}>
            <div className={d.sectionHead}>
              <h2 id={`${section.id}-title`} className={d.sectionTitle}>
                {section.name}
              </h2>
              <p className={d.served} data-open={when.open === undefined ? undefined : String(when.open)}>
                {when.text}
              </p>
            </div>
            <ul className={d.dishes}>
              {dishes.map((dish) => (
                <DishRow key={dish.id} {...props(dish)} />
              ))}
            </ul>
          </section>
        );
      })}

      <p className={d.photoNote}>
        Photos show each dish as it’s usually made, not as our kitchen plates it. Who took them is at the foot of the
        page.
      </p>

      {view.count > 0 && (
        <div className={d.barSlot}>
          <Link href={`${base}/cart`} className={d.bar}>
            <span className={d.barCount}>{view.count}</span>
            <span className={d.barText}>
              <strong>{inr(view.subtotal)}</strong>
              <small>plus {menu.tax.label}</small>
            </span>
            <span className={d.barGo}>
              View cart
              <HotelIcon name="chevron" />
            </span>
          </Link>
        </div>
      )}

      <Sheet ref={sheet} title={choosing?.name ?? ''} onClose={() => setChoosing(null)}>
        {choosing && (
          <ChoiceForm
            key={chooseKey}
            dish={choosing}
            onPick={(option) => {
              addDish(hotel.slug, choosing.id, option);
              sheet.current?.close();
            }}
          />
        )}
      </Sheet>
    </div>
  );
}
