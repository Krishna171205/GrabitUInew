import type { ReactNode } from 'react';
import type { Metadata, Viewport } from 'next';
import { notFound } from 'next/navigation';
import {
  HOTELS,
  hotelBySlug,
  type Hotel,
  type HotelIconName,
  type HotelItem,
  type HotelPlace,
  type HotelTopic,
} from '@/content/hotels';
import { canonicalUrl } from '@/lib/seo';
import { libreBaskerville } from '@/fonts/google';
import { HotelIcon } from '@/components/hotel/HotelIcon';
import { CopyButton, ShareButton } from '@/components/hotel/HotelButtons';
import { HotelNav, type HotelNavItem } from '@/components/hotel/HotelNav';
import { HotelRail } from '@/components/hotel/HotelRail';
import { HotelMap, PlaceCrop } from '@/components/hotel/HotelMap';
import { distanceKm, formatKm } from '@/components/stay/map';
import s from '@/components/hotel/hotel.module.css';

// A fixed list of hotels, each prerendered; any other slug is a 404.
export const dynamicParams = false;

export function generateStaticParams() {
  return HOTELS.map((hotel) => ({ slug: hotel.slug }));
}

// The browser's bar takes the hero's peacock teal.
export const viewport: Viewport = { themeColor: '#0B5D5E' };

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const hotel = hotelBySlug(slug);
  const title = hotel ? `${hotel.name} · Guest directory` : 'Guest directory';
  const description = hotel
    ? `Check-in, Wi-Fi, dining, services, places nearby and help for guests at ${hotel.name}, ${hotel.area}.`
    : 'A hotel guest directory.';
  const url = canonicalUrl(`/hotel/${slug}`);
  return {
    title: { absolute: title },
    description,
    // For guests holding the link, not for search.
    robots: { index: false, follow: false },
    alternates: { canonical: url },
    openGraph: { type: 'website', url, title, description },
  };
}

/** How many room items show before "More in your room". */
const ROOM_SHOWN = 8;

/** "CC BY-SA 4.0" → its deed on creativecommons.org; "CC0" → the public domain dedication. */
function licenceUrl(licence: string) {
  if (licence === 'CC0') return 'https://creativecommons.org/publicdomain/zero/1.0/';
  const m = /^CC (BY(?:-[A-Z]{2})*) (\d\.\d)$/.exec(licence);
  return m ? `https://creativecommons.org/licenses/${m[1].toLowerCase()}/${m[2]}/` : undefined;
}

/** "Mor Kothi" → "MK", for the monogram. */
const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .map((word) => word[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

function Section({
  id,
  n,
  title,
  lede,
  children,
}: {
  id: string;
  n: number;
  title: string;
  lede?: string;
  children: ReactNode;
}) {
  return (
    <section id={id} className={s.section} aria-labelledby={`${id}-title`}>
      <header className={s.secHead}>
        <span className={s.secNum} aria-hidden="true">
          {String(n).padStart(2, '0')}
        </span>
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
                {item.when && <span className={s.chip}>{item.when}</span>}
                {item.dial && <span className={s.dialChip}>Dial {item.dial}</span>}
              </p>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Things done in order, joined by a line. */
function Steps({ items }: { items: HotelItem[] }) {
  return (
    <ol className={s.steps}>
      {items.map((item) => (
        <li key={item.title} className={s.step}>
          <span className={s.stepIcon}>
            <HotelIcon name={item.icon} />
          </span>
          <div>
            <p className={s.itemTitle}>{item.title}</p>
            {item.detail && <p className={s.itemDetail}>{item.detail}</p>}
          </div>
        </li>
      ))}
    </ol>
  );
}

/** Check-in, checkout, Wi-Fi, the front desk and breakfast: what a guest looks for first. */
function KeyCard({ hotel }: { hotel: Hotel }) {
  const wifi = hotel.wifi;
  return (
    <section className={s.key} aria-labelledby="key-title">
      <div className={s.keyTop}>
        <h2 id="key-title" className={s.keyTitle}>
          Your stay
        </h2>
        {hotel.mock && <span className={s.keyTag}>Sample details</span>}
      </div>
      <div className={s.times}>
        <div className={s.time}>
          <span className={s.lbl}>Check-in</span>
          <span className={s.big}>{hotel.checkIn.time}</span>
          {hotel.checkIn.note && <span className={s.small}>{hotel.checkIn.note}</span>}
        </div>
        <div className={s.time}>
          <span className={s.lbl}>Checkout</span>
          <span className={s.big}>{hotel.checkOut.time}</span>
          {hotel.checkOut.note && <span className={s.small}>{hotel.checkOut.note}</span>}
        </div>
      </div>
      <dl className={s.facts}>
        {wifi && (
          <div className={s.fact}>
            <dt>
              <HotelIcon name="wifi" />
              Wi-Fi
            </dt>
            <dd>
              <span className={s.factMain}>{wifi.network}</span>
              {wifi.password && <span className={s.factNote}>Password: {wifi.password}</span>}
              {wifi.how && <span className={s.factNote}>{wifi.how}</span>}
              <CopyButton
                text={wifi.password ?? wifi.network}
                label={wifi.password ? 'Copy password' : 'Copy network name'}
              />
            </dd>
          </div>
        )}
        <div className={s.fact}>
          <dt>
            <HotelIcon name="bell" />
            Front desk
          </dt>
          <dd>
            <span className={s.factMain}>Dial {hotel.frontDesk.dial}</span>
            <span className={s.factNote}>{hotel.frontDesk.hours}</span>
          </dd>
        </div>
        {hotel.breakfast && (
          <div className={s.fact}>
            <dt>
              <HotelIcon name="cup" />
              Breakfast
            </dt>
            <dd>
              <span className={s.factMain}>{hotel.breakfast.time}</span>
              <span className={s.factNote}>{hotel.breakfast.where}</span>
            </dd>
          </div>
        )}
      </dl>
      <a className={s.sos} href="tel:112">
        <HotelIcon name="phone" />
        <span>
          Emergency? Call <strong>112</strong>
        </span>
      </a>
    </section>
  );
}

function PlaceCard({ place, away, icon }: { place: HotelPlace; away?: string; icon: HotelIconName }) {
  const pin = place.icon ?? icon;
  return (
    <a className={s.card} href={place.maps} target="_blank" rel="noopener noreferrer">
      <span className={s.cardMedia}>
        {place.photo ? (
          <>
            <img
              className={s.cardImg}
              src={place.photo.src}
              alt=""
              width={place.photo.w}
              height={place.photo.h}
              loading="lazy"
              decoding="async"
            />
            {place.photo.caption && <span className={s.cardCaption}>{place.photo.caption}</span>}
          </>
        ) : place.at ? (
          <PlaceCrop at={place.at} icon={pin} />
        ) : (
          <span className={s.cardBlank}>
            <HotelIcon name={pin} />
          </span>
        )}
      </span>
      <span className={s.cardName}>{place.name}</span>
      <span className={s.cardMeta}>{[place.kind, away].filter(Boolean).join(' · ')}</span>
      {place.note && <span className={s.cardNote}>{place.note}</span>}
    </a>
  );
}

function PlaceRow({ place, away }: { place: HotelPlace; away?: string }) {
  return (
    <li>
      <a className={s.row} href={place.maps} target="_blank" rel="noopener noreferrer">
        <span className={s.itemIcon}>
          <HotelIcon name={place.icon ?? 'pin'} />
        </span>
        <span className={s.rowText}>
          <span className={s.rowName}>{place.name}</span>
          <span className={s.rowMeta}>{[place.kind, place.note].filter(Boolean).join(' · ')}</span>
        </span>
        {away && <span className={s.rowAway}>{away}</span>}
        <HotelIcon name="chevron" className={s.rowChev} />
      </a>
    </li>
  );
}

export default async function HotelPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const hotel = hotelBySlug(slug);
  if (!hotel) notFound();

  const away = (place: HotelPlace) =>
    place.at ? formatKm(distanceKm(hotel.location.at, place.at)) : place.distance;
  const groupsOf = (...topics: HotelTopic[]) => hotel.nearby.filter((group) => topics.includes(group.topic));
  const rails = groupsOf('eat', 'do', 'shop');
  const essentials = groupsOf('essentials');
  const trips = groupsOf('trips');
  const photos = [...hotel.nearby.flatMap((group) => group.places), ...hotel.help.places].filter(
    (place, i, all) => place.photo && all.findIndex((other) => other.photo?.src === place.photo?.src) === i,
  );
  const roomShown = hotel.room.slice(0, ROOM_SHOWN);
  const roomMore = hotel.room.slice(ROOM_SHOWN);

  const nav: HotelNavItem[] = [
    { id: 'arrive', label: 'Arriving' },
    { id: 'room', label: 'Room' },
    { id: 'dining', label: 'Dining' },
    { id: 'services', label: 'Services' },
    { id: 'rules', label: 'Rules' },
    { id: 'nearby', label: 'Nearby' },
    { id: 'tips', label: `${hotel.city} tips` },
    { id: 'checkout', label: 'Checkout' },
    { id: 'help', label: 'Help' },
  ];
  const n = (id: string) => nav.findIndex((item) => item.id === id) + 1;

  return (
    <div className={`${s.page} ${libreBaskerville.variable}`}>
      <header className={s.hero}>
        <div className={s.heroBar}>
          <span className={s.mono} aria-hidden="true">
            {initialsOf(hotel.name)}
          </span>
          <span className={s.heroLabel}>Guest directory</span>
          <ShareButton title={`${hotel.name} · Guest directory`} />
        </div>
        <div className={s.heroGrid}>
          <div className={s.heroIn}>
            <svg className={s.arch} viewBox="0 0 300 400" aria-hidden="true" focusable="false">
              <path d="M8 400V134C8 74 86 42 150 8c64 34 142 66 142 126v266" />
              <path className={s.archIn} d="M20 400V138C20 86 90 56 150 24c60 32 130 62 130 114v262" />
            </svg>
            <p className={s.namaste} lang="hi">
              नमस्ते
            </p>
            <p className={s.welcome}>Welcome to</p>
            <h1 className={s.name}>{hotel.name}</h1>
            <p className={s.heroArea}>{hotel.area}</p>
            {hotel.mock && <p className={s.sample}>Sample hotel</p>}
          </div>
        </div>
      </header>

      <div className={s.layout}>
        <aside className={s.aside}>
          <KeyCard hotel={hotel} />
        </aside>

        <main className={s.main}>
          <section className={s.dial} aria-labelledby="dial-title">
            <div className={s.dialHead}>
              <h2 id="dial-title" className={s.dialTitle}>
                From your room phone
              </h2>
              {hotel.dialNote && <p className={s.dialNote}>{hotel.dialNote}</p>}
            </div>
            <ul className={s.dialGrid}>
              {hotel.dial.map((d) => (
                <li key={d.label} className={s.dialTile}>
                  <HotelIcon name={d.icon} className={s.dialIcon} />
                  <span className={s.dialExt} data-long={d.ext.length > 2 ? '' : undefined}>
                    {d.ext}
                  </span>
                  <span className={s.dialLabel}>{d.label}</span>
                </li>
              ))}
            </ul>
          </section>

          <HotelNav items={nav} />

          <Section id="arrive" n={n('arrive')} title="Arriving" lede="Getting here, and what to have ready at the desk.">
            <h3 className={s.h3}>Getting here</h3>
            <Items items={hotel.arrive.gettingHere} />
            <h3 className={s.h3}>At check-in</h3>
            <Steps items={hotel.arrive.atCheckIn} />
          </Section>

          <Section id="room" n={n('room')} title="Your room" lede="Where things are, and what to ask for.">
            <Items items={roomShown} />
            {roomMore.length > 0 && (
              <details className={s.more}>
                <summary>
                  <span>More in your room ({roomMore.length})</span>
                  <HotelIcon name="chevron" />
                </summary>
                <Items items={roomMore} />
              </details>
            )}
          </Section>

          <Section id="dining" n={n('dining')} title="Dining" lede="Where to eat in the hotel, and when.">
            <ul className={s.outlets}>
              {hotel.dining.map((outlet) => (
                <li key={outlet.name} className={s.outlet}>
                  <div className={s.outletHead}>
                    <span className={s.itemIcon}>
                      <HotelIcon name={outlet.icon} />
                    </span>
                    <div>
                      <h3 className={s.outletName}>{outlet.name}</h3>
                      <p className={s.outletKind}>{outlet.kind}</p>
                    </div>
                  </div>
                  <dl className={s.hours}>
                    {outlet.hours.map((h) => (
                      <div key={h.time} className={s.hoursRow}>
                        <dt>{h.label ?? 'Open'}</dt>
                        <dd>{h.time}</dd>
                      </div>
                    ))}
                  </dl>
                  {outlet.note && <p className={s.outletNote}>{outlet.note}</p>}
                  <p className={s.outletFoot}>
                    <span>
                      <HotelIcon name="pin" />
                      {outlet.where}
                    </span>
                    {outlet.dial && <span className={s.dialChip}>Dial {outlet.dial}</span>}
                  </p>
                </li>
              ))}
            </ul>
          </Section>

          <Section id="services" n={n('services')} title="Services" lede="Dial the number shown from your room phone.">
            <Items items={hotel.services} />
          </Section>

          <Section id="rules" n={n('rules')} title="House rules" lede="A few things we ask of every guest.">
            <Items items={hotel.rules} />
          </Section>

          <Section
            id="nearby"
            n={n('nearby')}
            title={`Around ${hotel.location.label}`}
            lede={
              hotel.location.exact
                ? 'Distances are in a straight line from the hotel. Tap a place for directions.'
                : `Distances are in a straight line from the middle of ${hotel.location.label}. Tap a place for directions.`
            }
          >
            <HotelMap location={hotel.location} name={hotel.name} />
            {hotel.address && (
              <div className={s.address}>
                <div>
                  <p className={s.addressLbl}>Address for cabs{hotel.mock ? ' · sample' : ''}</p>
                  <p className={s.addressText}>{hotel.address}</p>
                </div>
                <CopyButton text={hotel.address} label="Copy" />
              </div>
            )}
            {rails.map((group) => (
              <HotelRail key={group.heading} heading={group.heading}>
                {group.places.map((place) => (
                  <li key={place.name}>
                    <PlaceCard place={place} away={away(place)} icon={group.icon} />
                  </li>
                ))}
              </HotelRail>
            ))}
            {essentials.map((group) => (
              <div key={group.heading}>
                <h3 className={s.h3}>{group.heading}</h3>
                <ul className={s.rows}>
                  {group.places.map((place) => (
                    <PlaceRow key={place.name} place={place} away={away(place)} />
                  ))}
                </ul>
              </div>
            ))}
            {trips.map((group) => (
              <HotelRail key={group.heading} heading={group.heading}>
                {group.places.map((place) => (
                  <li key={place.name}>
                    <PlaceCard place={place} away={away(place)} icon={group.icon} />
                  </li>
                ))}
              </HotelRail>
            ))}
          </Section>

          <Section
            id="tips"
            n={n('tips')}
            title={`${hotel.city} tips`}
            lede="Things that make the city easier, from water to the metro."
          >
            <Items items={hotel.tips} />
            {hotel.phrases && (
              <>
                <h3 className={s.h3}>A few words of Hindi</h3>
                <ul className={s.phrases}>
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
              </>
            )}
          </Section>

          <Section id="checkout" n={n('checkout')} title="Checkout" lede="Your last day, step by step.">
            <Steps items={hotel.checkout} />
          </Section>

          <Section
            id="help"
            n={n('help')}
            title="Help, day or night"
            lede={`The front desk is open around the clock: dial ${hotel.frontDesk.dial} from your room.`}
          >
            <ul className={s.lines}>
              {hotel.help.lines.map((line, i) => (
                <li key={line.number}>
                  <a className={i === 0 ? `${s.line} ${s.lineMain}` : s.line} href={`tel:${line.number}`}>
                    <span className={s.lineNum}>{line.number}</span>
                    <span className={s.lineText}>
                      <span className={s.lineLabel}>{line.label}</span>
                      {line.note && <span className={s.lineNote}>{line.note}</span>}
                    </span>
                  </a>
                </li>
              ))}
            </ul>
            <ul className={s.rows}>
              {hotel.help.places.map((place) => (
                <PlaceRow key={place.name} place={place} away={away(place)} />
              ))}
            </ul>
          </Section>
        </main>
      </div>

      <footer className={s.footer}>
        <div className={s.footIn}>
          <p className={s.footName}>
            {hotel.name} <span>· {hotel.area}</span>
          </p>
          {hotel.mock && (
            <p className={s.footSample}>
              <strong>This is a sample.</strong> {hotel.name} isn’t a real hotel. Its name, address, times, Wi-Fi,
              extensions, restaurants, services and rules are examples, there to show how a hotel’s guide could look.
              The {hotel.city} facts, places, distances and helplines are real, from the sources below.
            </p>
          )}
          <h2 className={s.footTitle}>Sources</h2>
          <ul className={s.sources}>
            {hotel.sources.map((source) => (
              <li key={source.url}>
                <a href={source.url} target="_blank" rel="noopener noreferrer">
                  {source.name}
                </a>{' '}
                <span>· {source.for}</span>
              </li>
            ))}
          </ul>
          {photos.length > 0 && (
            <details className={s.credits}>
              <summary>Photo credits ({photos.length})</summary>
              <ul>
                {photos.map((place) => {
                  const credit = place.photo!.credit;
                  const deed = licenceUrl(credit.license);
                  return (
                    <li key={place.photo!.src}>
                      {place.name}:{' '}
                      <a href={credit.url} target="_blank" rel="noopener noreferrer">
                        photo
                      </a>{' '}
                      by {credit.author},{' '}
                      {deed ? (
                        <a href={deed} target="_blank" rel="noopener noreferrer license">
                          {credit.license}
                        </a>
                      ) : (
                        credit.license
                      )}
                    </li>
                  );
                })}
              </ul>
            </details>
          )}
        </div>
      </footer>
    </div>
  );
}
