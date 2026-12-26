import type { ReactNode } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  hotelBySlug,
  type Hotel,
  type HotelIconName,
  type HotelItem,
  type HotelPhoto,
  type HotelPlace,
  type HotelTopic,
} from '@/content/hotels';
import { formatHours } from '@/lib/hotel/hours';
import { glimpsePhotos } from '@/lib/hotel/glimpse';
import { hotelMetadata } from '@/lib/hotel/meta';
import { awayFrom } from '@/lib/hotel/places';
import { AskUs } from '@/components/hotel/AskUs';
import { DialGrid } from '@/components/hotel/DialGrid';
import { FloatBar } from '@/components/hotel/FloatBar';
import { Glimpse } from '@/components/hotel/Glimpse';
import { Greeting, RoomPill } from '@/components/hotel/HeroBits';
import { ShareButton } from '@/components/hotel/HotelButtons';
import { HotelFooter, photosOf } from '@/components/hotel/HotelFooter';
import { HotelIcon } from '@/components/hotel/HotelIcon';
import { PlaceCard, PlaceRow } from '@/components/hotel/Places';
import { MovingRow } from '@/components/hotel/MovingRow';
import { EatIn, ServiceGrid } from '@/components/hotel/Services';
import { SettleIn } from '@/components/hotel/SettleIn';
import s from '@/components/hotel/hotel.module.css';

export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  return hotelMetadata(slug);
}

/** The groups of places "Around you" shows as moving rows, in this order. */
const TOPICS: HotelTopic[] = ['eat', 'do', 'shop', 'essentials', 'trips'];

/** A row's places with the photographed ones first, as the stay guide orders them. */
const photosFirst = (places: readonly HotelPlace[]) =>
  [...places].sort((a, b) => Number(Boolean(b.photo)) - Number(Boolean(a.photo)));

/** "Mor Kothi" → "MK", for the monogram. */
const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .map((word) => word[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

function Section({ id, title, lede, children }: { id: string; title: string; lede?: string; children: ReactNode }) {
  return (
    <section id={id} className={s.section} aria-labelledby={`${id}-title`}>
      <header className={s.secHead}>
        <h2 id={`${id}-title`} className={s.h2}>
          {title}
        </h2>
        {lede && <p className={s.lede}>{lede}</p>}
      </header>
      {children}
    </section>
  );
}

function Items({ items }: { items: HotelItem[] }) {
  return (
    <ul className={s.items}>
      {items.map((item) => (
        <li key={item.title} className={s.item}>
          <span className={s.itemIcon}>
            <HotelIcon name={item.icon} />
          </span>
          <div>
            <p className={s.itemTitle}>{item.title}</p>
            {item.detail && <p className={s.itemDetail}>{item.detail}</p>}
            {(item.when || item.dial) && (
              <p className={s.itemMeta}>
                {item.when && <span className={s.tag}>{item.when}</span>}
                {item.dial && <span className={s.tag}>Dial {item.dial}</span>}
              </p>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}

/** A heading that opens to show what's under it, for what a guest looks up rather than reads. */
function Fold({ icon, title, children }: { icon: HotelIconName; title: string; children: ReactNode }) {
  return (
    <details className={s.fold}>
      <summary>
        <span className={s.foldIcon}>
          <HotelIcon name={icon} />
        </span>
        <span className={s.foldTitle}>{title}</span>
        <HotelIcon name="chevron" className={s.foldChev} />
      </summary>
      <div className={s.foldBody}>{children}</div>
    </details>
  );
}

/** The dishes whose photos front the dining card: the menu's favourites that have one. */
function frontDishes(hotel: Hotel): { name: string; photo: HotelPhoto }[] {
  const menu = hotel.menu;
  if (!menu) return [];
  const dishes = menu.sections.flatMap((section) => section.dishes);
  return menu.picks
    .flatMap((id) => {
      const dish = dishes.find((one) => one.id === id);
      return dish?.photo ? [{ name: dish.name, photo: dish.photo }] : [];
    })
    .slice(0, 3);
}

function DiningCard({ hotel, base }: { hotel: Hotel; base: string }) {
  const menu = hotel.menu;
  if (!menu) return null;
  const outlet = hotel.dining.find((place) => place.menu);
  const hours = outlet?.hours[0]?.open;
  const count = menu.sections.reduce((n, section) => n + section.dishes.length, 0);
  return (
    <Link href={`${base}/dining`} className={s.diningCard}>
      <span className={s.diningPhotos} aria-hidden="true">
        {frontDishes(hotel).map((dish) => (
          <img
            key={dish.photo.src}
            src={dish.photo.src}
            alt=""
            width={dish.photo.w}
            height={dish.photo.h}
            loading="lazy"
            decoding="async"
          />
        ))}
      </span>
      <span className={s.diningText}>
        <span className={s.diningKicker}>In-room dining{hours ? ` · Open ${formatHours(hours)}` : ''}</span>
        <span className={s.diningTitle}>Hungry? We’ll bring it to your room.</span>
        <span className={s.diningMeta}>
          {count} dishes, from {hotel.city} favourites to a late-night bowl of khichdi. About {menu.eta[0]}–
          {menu.eta[1]} minutes to your door.
        </span>
      </span>
      <span className={s.diningGo}>
        See the menu
        <HotelIcon name="chevron" />
      </span>
    </Link>
  );
}

export default async function HotelHome({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const hotel = hotelBySlug(slug);
  if (!hotel) notFound();

  const base = `/hotel/${hotel.slug}`;
  const groups = TOPICS.flatMap((topic) => hotel.nearby.filter((group) => group.topic === topic));
  const [sos, ...lines] = hotel.help.lines;
  const shownPlaces = [...groups.flatMap((group) => photosFirst(group.places)), ...hotel.help.places];
  const services = hotel.services.map((item) => ({ name: item.title, photo: item.photo }));
  const photos = photosOf([...glimpsePhotos(hotel), ...frontDishes(hotel), ...services, ...shownPlaces]);

  return (
    <>
      <header className={s.hero}>
        <div className={s.heroBar}>
          <span className={s.mono} aria-hidden="true">
            {initialsOf(hotel.name)}
          </span>
          <div className={s.heroBrand}>
            <h1 className={s.heroName}>{hotel.name}</h1>
            <span className={s.heroArea}>{hotel.area}</span>
          </div>
          <RoomPill onDark />
          <ShareButton title={`${hotel.name} · Guest directory`} />
        </div>
        <div className={s.heroBody}>
          <div className={s.heroHello}>
            <p className={s.namaste}>
              <span lang="hi">नमस्ते</span>
              <Greeting />
            </p>
            {hotel.mock && <p className={s.sample}>Sample hotel</p>}
          </div>
          <Glimpse />
          <div className={s.heroActions}>
            {hotel.menu && (
              <Link href={`${base}/dining`} className={s.heroPrimary}>
                <HotelIcon name="cloche" />
                Order food
              </Link>
            )}
            <a href="#ask" className={s.heroSecondary}>
              <HotelIcon name="chat" />
              Ask for anything
            </a>
          </div>
        </div>
      </header>

      <main className={s.main}>
        <Section id="settle" title="Just checked in?" lede="The first things to sort, in order. Tick each one off as you go.">
          <SettleIn />
        </Section>

        <Section
          id="services"
          title="Hotel services"
          lede="Food to your room, our restaurants, and everything else we do. Tap a service to see more or to ask for it."
        >
          <DiningCard hotel={hotel} base={base} />
          <h3 className={s.h3}>Restaurants and bars</h3>
          <EatIn />
          <ServiceGrid title="Everything else" />
        </Section>

        <Section
          id="nearby"
          title="Around you"
          lede={
            hotel.location.exact
              ? 'Walks are timed from the hotel, roughly. Tap a place for directions.'
              : `Walks are timed from the middle of ${hotel.location.label}, roughly. Tap a place for directions.`
          }
        >
          {groups.map((group, i) => (
            <MovingRow key={group.topic} title={group.heading} delay={i * 700}>
              {photosFirst(group.places).map((place) => (
                <li key={place.name}>
                  <PlaceCard place={place} away={awayFrom(hotel.location.at, place)} icon={group.icon} />
                </li>
              ))}
            </MovingRow>
          ))}
          <Link href={`${base}/nearby`} className={s.ghost}>
            <HotelIcon name="pin" />
            Map and every place
          </Link>
        </Section>

        <Section
          id="ask"
          title="Ask us anything"
          lede="Tap what you need and it goes straight to the right team. You can see where each request has got to."
        >
          <AskUs />
        </Section>

        <Section
          id="help"
          title="Help, day or night"
          lede={`The front desk never closes: dial ${hotel.frontDesk.dial} from your room phone.`}
        >
          <div className={s.help}>
            {sos && (
              <a className={s.sos} href={`tel:${sos.number}`}>
                <span className={s.sosNum}>{sos.number}</span>
                <span>
                  <strong>{sos.label}</strong>
                  {sos.note && <small>{sos.note}</small>}
                </span>
                <HotelIcon name="phone" />
              </a>
            )}
            <ul className={s.lines}>
              {lines.map((line) => (
                <li key={line.number}>
                  <a className={s.line} href={`tel:${line.number}`}>
                    <span className={s.lineNum}>{line.number}</span>
                    <span className={s.lineLabel}>{line.label}</span>
                    {line.note && <small>{line.note}</small>}
                  </a>
                </li>
              ))}
            </ul>
            <ul className={s.placeList}>
              {hotel.help.places.map((place) => (
                <PlaceRow key={place.name} place={place} away={awayFrom(hotel.location.at, place)} icon="pin" />
              ))}
            </ul>
          </div>
        </Section>

        <Section id="know" title="Good to know" lede="Look things up when you need them.">
          <div className={s.folds}>
            <Fold icon="key" title="Check-in and checkout">
              <Items
                items={[
                  { icon: 'key', title: `Check-in from ${hotel.checkIn.time}`, detail: hotel.checkIn.note },
                  { icon: 'clock', title: `Checkout by ${hotel.checkOut.time}`, detail: hotel.checkOut.note },
                  ...hotel.arrive.atCheckIn,
                ]}
              />
            </Fold>
            <Fold icon="plane" title="Getting here">
              <Items items={hotel.arrive.gettingHere} />
            </Fold>
            <Fold icon="bed" title="In your room">
              <Items items={hotel.room} />
            </Fold>
            <Fold icon="phone" title="From your room phone">
              <DialGrid dial={hotel.dial} note={hotel.dialNote} />
            </Fold>
            <Fold icon="home" title="House rules">
              <Items items={hotel.rules} />
            </Fold>
            <Fold icon="luggage" title="Checking out">
              <Items items={hotel.checkout} />
            </Fold>
            <Fold icon="language" title={`${hotel.city} tips`}>
              <Items items={hotel.tips} />
              {hotel.phrases && (
                <ul className={s.phrases} aria-label="A few words of Hindi">
                  {hotel.phrases.map((phrase) => (
                    <li key={phrase.say} className={s.phrase}>
                      <span className={s.phraseLocal} lang="hi">
                        {phrase.local}
                      </span>
                      <span className={s.phraseSay}>{phrase.say}</span>
                      <span className={s.phraseMeans}>{phrase.means}</span>
                    </li>
                  ))}
                </ul>
              )}
            </Fold>
          </div>
        </Section>
      </main>

      <HotelFooter hotel={hotel} photos={photos} />
      <FloatBar />
    </>
  );
}
