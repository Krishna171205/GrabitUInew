import { Fragment, type ReactNode } from 'react';
import type { Metadata, Viewport } from 'next';
import { notFound } from 'next/navigation';
import {
  STAYS,
  stayBySlug,
  type LatLng,
  type Stay,
  type StayAmenity,
  type StayIconName,
  type StayPlace,
  type StayRule,
  type StayTopic,
} from '@/content/stays';
import { canonicalUrl } from '@/lib/seo';
import { GoogleLogo, InstagramLogo, StayIcon, type IconName } from '@/components/stay/StayIcon';
import { CopyButton, ShareButton } from '@/components/stay/StayButtons';
import { StayGallery } from '@/components/stay/StayGallery';
import { StayCarousel } from '@/components/stay/StayCarousel';
import { ShowMore } from '@/components/stay/StayDialog';
import { StayNav, type StayNavItem } from '@/components/stay/StayNav';
import { PlaceMap, StayMap } from '@/components/stay/StayMap';
import { distanceKm, formatKm } from '@/components/stay/map';
import { photoSrc, photoSrcSet } from '@/components/stay/photo';
import s from '@/components/stay/stay.module.css';

// A fixed list of homes, each prerendered; any other slug is a 404.
export const dynamicParams = false;

export function generateStaticParams() {
  return STAYS.map((stay) => ({ slug: stay.slug }));
}

// White browser chrome to match the page, not the app's off-white.
export const viewport: Viewport = { themeColor: '#ffffff' };

const titleOf = (stay: Stay | undefined) => (stay?.name ? `${stay.name} · Guest guide` : 'Guest guide');

/** "a, b and c" */
const listOf = (items: string[]) =>
  items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const stay = stayBySlug(slug);
  const title = titleOf(stay);
  const has = ['House rules'];
  if (stay?.host.note) has.push('a note from your host');
  if (stay?.reviews || stay?.instagram) has.push('guest reviews and Instagram');
  if (stay?.nearby?.length) has.push('places nearby');
  const description = `${stay?.kind ? `${stay.kind}. ` : ''}${listOf(has)}.`;
  const url = canonicalUrl(`/stay/${slug}`);
  return {
    title: { absolute: title },
    description,
    // A private home: the guide is for guests holding the link, not for search.
    robots: { index: false, follow: false },
    alternates: { canonical: url },
    openGraph: { type: 'website', url, title, description },
  };
}

type PlaceGroup = NonNullable<Stay['nearby']>[number];

/** The groups of places the page's menu links to, by the name it gives them. */
const MENU: Partial<Record<StayTopic, string>> = { eat: 'Eat', do: 'Things to do', essentials: 'Essentials' };

/** How far a place is: measured from the home's point where both have one. */
const awayFrom = (home: LatLng | undefined, place: StayPlace) =>
  home && place.at ? formatKm(distanceKm(home, place.at)) : place.distance;

/** A phone number as a tel: link wants it. */
const telOf = (phone: string) => `tel:${phone.replace(/[^\d+]/g, '')}`;

/** "CC BY-SA 4.0" → its deed on creativecommons.org; "CC0" → the public domain dedication. */
function licenceUrl(licence: string) {
  if (licence === 'CC0') return 'https://creativecommons.org/publicdomain/zero/1.0/';
  const m = /^CC (BY(?:-[A-Z]{2})*) (\d\.\d)$/.exec(licence);
  return m ? `https://creativecommons.org/licenses/${m[1].toLowerCase()}/${m[2]}/` : undefined;
}

function Fact({ label, value }: { label: string; value?: string }) {
  return (
    <div className={s.cell}>
      <span className={s.lbl}>{label}</span>
      <span className={s.val}>{value ?? 'Ask your host'}</span>
    </div>
  );
}

function RuleList({ items }: { items: StayRule[] }) {
  return (
    <ul className={s.list}>
      {items.map((rule) => (
        <li key={rule.title} className={s.item}>
          <StayIcon name={rule.icon} className={s.icon} />
          <div>
            <p className={s.itemTitle}>{rule.title}</p>
            {rule.detail && <p className={s.itemDetail}>{rule.detail}</p>}
          </div>
        </li>
      ))}
    </ul>
  );
}

function Amenity({ item, detailed = false }: { item: StayAmenity; detailed?: boolean }) {
  return (
    <li className={`${s.amenity} ${item.missing ? s.missing : ''}`}>
      <span className={s.amIcon}>
        <StayIcon name={item.icon} />
      </span>
      <div>
        <p className={s.amName}>
          {item.missing && <span className={s.srOnly}>Not included: </span>}
          {item.name}
        </p>
        {detailed && item.detail && <p className={s.itemDetail}>{item.detail}</p>}
      </div>
    </li>
  );
}

function PlaceCard({ place, icon, home }: { place: StayPlace; icon: StayIconName; home?: LatLng }) {
  const away = awayFrom(home, place);
  const glyph = place.icon ?? icon;
  const label = [place.name, place.kind, place.note, away].filter(Boolean).join(', ');
  return (
    <li>
      <a
        className={s.placeCard}
        href={place.maps}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`${label}. Opens Google Maps`}
      >
        <span className={s.media}>
          {place.photo ? (
            <img src={place.photo.src} alt="" loading="lazy" decoding="async" />
          ) : place.at ? (
            <PlaceMap at={place.at} icon={glyph} />
          ) : (
            <span className={s.mediaIcon}>
              <StayIcon name={glyph} />
            </span>
          )}
          {away && <span className={s.chip}>{away}</span>}
          {place.photo?.caption && <span className={s.caption}>{place.photo.caption}</span>}
        </span>
        <span className={s.cardName}>{place.name}</span>
        <span className={s.cardMeta}>{place.kind}</span>
        {place.note && <span className={s.cardMeta}>{place.note}</span>}
      </a>
    </li>
  );
}

/** A place as a line of a list: the essentials, and every place of a row behind "Show all". */
function PlaceRow({ place, icon, home }: { place: StayPlace; icon: StayIconName; home?: LatLng }) {
  return (
    <li>
      <a className={s.place} href={place.maps} target="_blank" rel="noopener noreferrer">
        <span className={s.tile}>
          <StayIcon name={place.icon ?? icon} />
        </span>
        <span className={s.placeTxt}>
          <span className={s.placeName}>{place.name}</span>
          <span className={s.placeMeta}>{[place.kind, awayFrom(home, place)].filter(Boolean).join(' · ')}</span>
          {place.note && <span className={s.placeNote}>{place.note}</span>}
        </span>
      </a>
    </li>
  );
}

/** A group of places as a row of cards; a long one also opens as a list. */
function PlaceCarousel({
  group,
  home,
  inColumn = false,
  auto = false,
}: {
  group: PlaceGroup;
  home?: LatLng;
  inColumn?: boolean;
  /** Moves on its own, right to left. */
  auto?: boolean;
}) {
  // Show places with photos first while keeping the curated order inside each group.
  const places = [...group.places].sort((a, b) => Number(Boolean(b.photo)) - Number(Boolean(a.photo)));
  return (
    <StayCarousel
      id={`stay-${group.topic}`}
      heading={group.heading}
      inColumn={inColumn}
      auto={auto}
      all={
        places.length > 4
          ? {
              label: `Show all ${places.length}`,
              content: (
                <ul className={s.places}>
                  {places.map((place) => (
                    <PlaceRow key={place.name} place={place} icon={group.icon} home={home} />
                  ))}
                </ul>
              ),
            }
          : undefined
      }
    >
      {places.map((place) => (
        <PlaceCard key={place.name} place={place} icon={group.icon} home={home} />
      ))}
    </StayCarousel>
  );
}

/** A line of the card: its icon in red, what it is, and where it goes or what it does. */
function CardRow({
  icon,
  title,
  sub,
  href,
  action,
}: {
  icon: IconName;
  title: string;
  sub?: ReactNode;
  href?: string;
  action?: ReactNode;
}) {
  const body = (
    <>
      <span className={s.rowIcon} aria-hidden="true">
        <StayIcon name={icon} />
      </span>
      <span className={s.rowTxt}>
        <span className={s.rowTitle}>{title}</span>
        {sub && <span className={s.rowSub}>{sub}</span>}
      </span>
    </>
  );
  return (
    <li>
      {href ? (
        <a className={s.row} href={href}>
          {body}
          <StayIcon name="chevron" className={s.rowGo} />
        </a>
      ) : (
        <div className={s.row}>
          {body}
          {action}
        </div>
      )}
    </li>
  );
}

function Stars({ rating, small = false }: { rating: number; small?: boolean }) {
  const filled = Math.round(Math.max(0, Math.min(5, rating)));
  return (
    <span className={`${s.stars} ${small ? s.starsSm : ''}`} aria-label={`${rating.toFixed(1)} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <span key={i} className={i <= filled ? s.starOn : s.starOff}>
          <StayIcon name="star" />
        </span>
      ))}
    </span>
  );
}

export default async function StayPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const stay = stayBySlug(slug);
  if (!stay) notFound();

  const { host, wifi, photos, amenities, location, reviews, instagram, source } = stay;
  const hasSocial = !!(reviews || instagram);
  const home = location?.at;
  const title = titleOf(stay);

  // Food and things to do lead the page; essentials follow the house rules; trips, the map.
  const nearby = stay.nearby ?? [];
  const first = nearby.filter((group) => group.topic === 'eat' || group.topic === 'do');
  const essentials = nearby.filter((group) => group.topic === 'essentials');
  const trips = nearby.filter((group) => group.topic === 'trips');

  const allAmenities = amenities?.groups.flatMap((group) => group.items) ?? [];
  const preview = (amenities?.preview ?? [])
    .map((name) => allAmenities.find((item) => item.name === name))
    .filter((item): item is StayAmenity => !!item);
  const offered = allAmenities.filter((item) => !item.missing).length;
  const hasHome = !!(stay.kind || stay.facts || stay.highlights?.length || stay.about || stay.beds?.length || amenities);
  const subParts = [stay.area, host.name && `Hosted by ${host.name}`].filter(Boolean);

  // The card: what an in-room guest needs (timings, Wi-Fi, rules, host phone, emergency).
  const arrival = !!(stay.checkIn || stay.checkOut || wifi || host.phone);
  const hasWifi = !!wifi || allAmenities.some((item) => item.icon === 'wifi' && !item.missing);
  const rules = stay.rules.flatMap((group) => group.items);
  const rulesInBrief = [
    ...rules.slice(0, 3).map((rule) => rule.title),
    ...(rules.length > 3 ? [`${rules.length - 3} more`] : []),
  ].join(' · ');
  // With a "Meet your host" section the host's note goes there, not in the card.
  const noteInCard = !!host.note && !host.name;
  const hasCard = arrival || !!source || noteInCard;
  const initial = host.name?.trim().charAt(0).toUpperCase();
  const years = host.since ? /^(\d+)\s+(.+)$/.exec(host.since) : null;
  const hostLine = [host.since, host.responseTime && `Responds ${host.responseTime.toLowerCase()}`]
    .filter(Boolean)
    .join(' · ');

  const menu: StayNavItem[] = [
    ...(hasSocial ? [{ id: 'stay-reviews', label: reviews && instagram ? 'Reviews & IG' : reviews ? 'Reviews' : 'Instagram' }] : []),
    ...first.map((group) => ({ id: `stay-${group.topic}`, label: MENU[group.topic] ?? group.heading })),
    { id: 'stay-rules', label: 'House rules' },
    ...essentials.map((group) => ({ id: `stay-${group.topic}`, label: MENU[group.topic] ?? group.heading })),
    ...(hasHome ? [{ id: 'stay-home', label: 'The home' }] : []),
    ...(location ? [{ id: 'stay-where', label: 'Location' }] : []),
    ...(host.name ? [{ id: 'stay-host', label: 'Host' }] : []),
    { id: 'stay-know', label: 'Things to know' },
  ];
  // A short page needs no menu.
  const hasMenu = menu.length > 3;

  const credits = nearby
    .flatMap((group) => group.places)
    .flatMap((place) =>
      place.photo ? [{ place: place.name, credit: place.photo.credit, standIn: !!place.photo.caption }] : [],
    );

  return (
    <div className={[s.page, photos && s.withPhotos, hasMenu && s.hasNav].filter(Boolean).join(' ')}>
      <header className={s.bar}>
        <div className={s.barIn}>
          <span className={s.mark}>
            <StayIcon name="home" />
            Guest guide
          </span>
        </div>
      </header>

      <main className={s.wrap}>
        <div id="stay-top" className={s.top}>
          <div className={s.head}>
            <div>
              <h1 className={s.title}>{stay.name ?? 'Welcome'}</h1>
              {subParts.length > 0 && <p className={s.sub}>{subParts.join(' · ')}</p>}
            </div>
            <ShareButton title={title} />
          </div>
          {photos && <StayGallery title={title} cover={photos.cover} rooms={photos.rooms} />}
        </div>

        {hasMenu && (
          <nav className={s.quickNav} aria-label="Quick jump">
            <ul className={s.quickList}>
              {menu.map((item) => (
                <li key={item.id}>
                  <a className={s.quickChip} href={`#${item.id}`}>
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        )}

        {hasMenu && <StayNav items={menu} after="stay-top" />}

        <div className={s.grid}>
          <div className={s.col}>
            {hasSocial && (
              <section id="stay-reviews" className={`${s.sec} ${s.firstSec}`} aria-labelledby="stay-reviews-h">
                <div className={s.socialHeadRow}>
                  <div>
                    <h2 id="stay-reviews-h" className={s.h2}>
                      {reviews && instagram ? 'Reviews & Instagram' : reviews ? 'Google reviews' : 'Instagram'}
                    </h2>
                    <p className={s.lede}>
                      {reviews && instagram
                        ? 'See what past guests say on Google and follow the property on Instagram.'
                        : reviews
                          ? 'See what past guests say on Google.'
                          : 'Follow the property on Instagram for updates and stay reels.'}
                    </p>
                  </div>
                  {stay.mock && <span className={s.mockBadge}>Sample preview</span>}
                </div>

                <div className={`${s.socialGrid} ${reviews && instagram ? s.socialTwo : ''}`}>
                  {reviews && (
                    <article className={s.socialCard} aria-label="Google reviews">
                      <div className={s.socialCardTop}>
                        <span className={`${s.socialBadge} ${s.socialBadgeGoogle}`} aria-hidden="true">
                          <GoogleLogo />
                        </span>
                        <div className={s.socialMeta}>
                          <h3 className={s.socialTitle}>Google reviews</h3>
                          <p className={s.ratingLine}>
                            <b>{reviews.rating.toFixed(1)}</b>
                            <Stars rating={reviews.rating} />
                            <span>({reviews.count} reviews)</span>
                          </p>
                        </div>
                      </div>

                      {!!reviews.highlights?.length && (
                        <ul className={s.reviewList}>
                          {reviews.highlights.map((item) => (
                            <li key={`${item.author}-${item.date}`} className={s.reviewItem}>
                              <div className={s.reviewMeta}>
                                <b>{item.author}</b>
                                <span>{item.date}</span>
                              </div>
                              <Stars rating={item.rating} small />
                              <p className={s.reviewText}>“{item.text}”</p>
                            </li>
                          ))}
                        </ul>
                      )}

                      <div className={s.socialActions}>
                        <a className={s.socialBtnPrimary} href={reviews.url} target="_blank" rel="noopener noreferrer">
                          Read on Google
                          <StayIcon name="external" />
                        </a>
                        {reviews.writeUrl && (
                          <a className={s.socialBtn} href={reviews.writeUrl} target="_blank" rel="noopener noreferrer">
                            Write a review
                          </a>
                        )}
                      </div>
                    </article>
                  )}

                  {instagram && (
                    <article className={s.socialCard} aria-label="Property Instagram">
                      <div className={s.socialCardTop}>
                        <span className={`${s.socialBadge} ${s.socialBadgeIg}`} aria-hidden="true">
                          <InstagramLogo />
                        </span>
                        <div className={s.socialMeta}>
                          <h3 className={s.socialTitle}>@{instagram.handle}</h3>
                          <p className={s.socialSub}>Instagram</p>
                        </div>
                      </div>

                      {instagram.bio && <p className={s.igBio}>{instagram.bio}</p>}

                      {!!instagram.photos?.length && (
                        <a
                          className={s.igGrid}
                          href={instagram.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`View @${instagram.handle} photos on Instagram`}
                        >
                          {instagram.photos.slice(0, 4).map((photo) => (
                            <span key={photo.src} className={s.igShot}>
                              <img
                                src={photoSrc(photo, 480)}
                                srcSet={photoSrcSet(photo)}
                                sizes="(min-width: 744px) 180px, 45vw"
                                alt=""
                                loading="lazy"
                                decoding="async"
                              />
                            </span>
                          ))}
                        </a>
                      )}

                      <div className={s.socialActions}>
                        <a className={s.socialBtnPrimary} href={instagram.url} target="_blank" rel="noopener noreferrer">
                          Follow on Instagram
                          <StayIcon name="external" />
                        </a>
                      </div>
                    </article>
                  )}
                </div>
              </section>
            )}

            {first.map((group) => (
              <PlaceCarousel key={group.topic} group={group} home={home} inColumn auto />
            ))}

            <section id="stay-rules" className={s.sec} aria-labelledby="stay-rules-h">
              <h2 id="stay-rules-h" className={s.h2}>
                House rules
              </h2>
              <p className={s.lede}>A few things your host asks of every guest.</p>
              {stay.rules.map((group) => (
                <div key={group.heading} className={s.group}>
                  <h3 className={s.h3}>{group.heading}</h3>
                  <RuleList items={group.items} />
                </div>
              ))}
            </section>

            {essentials.map((group) => (
              <section
                key={group.topic}
                id={`stay-${group.topic}`}
                className={s.sec}
                aria-labelledby={`stay-${group.topic}-h`}
              >
                <h2 id={`stay-${group.topic}-h`} className={s.h2}>
                  {group.heading}
                </h2>
                <ul className={s.places}>
                  {group.places.map((place) => (
                    <PlaceRow key={place.name} place={place} icon={group.icon} home={home} />
                  ))}
                </ul>
              </section>
            ))}

            {hasHome && (
              <div id="stay-home" className={s.homeWrap}>
                {(stay.kind || stay.facts || !!stay.highlights?.length || stay.about) && (
                  <section className={s.sec} aria-labelledby="stay-about-h">
                    <h2 id="stay-about-h" className={s.h2}>
                      About this home
                    </h2>
                    {(stay.kind || stay.facts) && (
                      <div className={s.homeSpecs}>
                        {stay.kind && <p className={s.kind}>{stay.kind}</p>}
                        {stay.facts && <p className={s.facts}>{stay.facts.join(' · ')}</p>}
                      </div>
                    )}
                    {!!stay.highlights?.length && (
                      <ul className={s.highlights}>
                        {stay.highlights.map((item) => (
                          <li key={item.title}>
                            <StayIcon name={item.icon} className={s.icon} />
                            <div>
                              <p className={s.hiTitle}>{item.title}</p>
                              {item.detail && <p className={s.hiDetail}>{item.detail}</p>}
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                    {stay.about && (
                      <>
                        <div className={s.clamp}>
                          {stay.about.text.map((para) => (
                            <p key={para}>{para}</p>
                          ))}
                        </div>
                        <ShowMore label="Show more" title="About this space">
                          <div className={s.prose}>
                            {stay.about.text.map((para) => (
                              <p key={para}>{para}</p>
                            ))}
                            {stay.about.parts?.map((part) => (
                              <Fragment key={part.heading}>
                                <h3 className={s.h3}>{part.heading}</h3>
                                {part.text.map((para) => (
                                  <p key={para}>{para}</p>
                                ))}
                              </Fragment>
                            ))}
                          </div>
                        </ShowMore>
                      </>
                    )}
                  </section>
                )}

                {!!stay.beds?.length && (
                  <StayCarousel heading="Where you’ll sleep" inColumn wide>
                    {stay.beds.map((bed) => (
                      <li key={bed.room}>
                        <div className={s.bedCard}>
                          <span className={`${s.media} ${s.mediaWide}`}>
                            {bed.photo ? (
                              <img
                                src={photoSrc(bed.photo, 720)}
                                srcSet={photoSrcSet(bed.photo)}
                                sizes="(min-width: 950px) 320px, 70vw"
                                alt=""
                                loading="lazy"
                                decoding="async"
                              />
                            ) : (
                              <span className={s.mediaIcon}>
                                <StayIcon name="bed" />
                              </span>
                            )}
                          </span>
                          <p className={s.cardName}>{bed.room}</p>
                          <p className={s.cardMeta}>{bed.beds}</p>
                        </div>
                      </li>
                    ))}
                  </StayCarousel>
                )}

                {amenities && (
                  <section className={s.sec} aria-labelledby="stay-amenities-h">
                    <h2 id="stay-amenities-h" className={s.h2}>
                      What this place offers
                    </h2>
                    <ul className={s.amenityGrid}>
                      {preview.map((item) => (
                        <Amenity key={item.name} item={item} />
                      ))}
                    </ul>
                    <div className={s.secFoot}>
                      <ShowMore label={`Show all ${offered} amenities`} title="What this place offers" look="button">
                        {amenities.groups.map((group) => (
                          <div key={group.heading} className={s.amGroup}>
                            <h3 className={s.h3}>{group.heading}</h3>
                            <ul className={s.amList}>
                              {group.items.map((item) => (
                                <Amenity key={item.name} item={item} detailed />
                              ))}
                            </ul>
                          </div>
                        ))}
                      </ShowMore>
                    </div>
                  </section>
                )}
              </div>
            )}
          </div>

          {hasCard && (
            <aside className={s.aside} aria-label="Your stay">
              <div className={s.card}>
                {arrival && (
                  <>
                    <h2 className={s.cardTitle}>Your stay</h2>
                    <div className={s.box}>
                      <div className={s.boxRow}>
                        <Fact label="Check-in" value={stay.checkIn} />
                        <Fact label="Checkout" value={stay.checkOut} />
                      </div>
                    </div>
                    <ul className={s.rows}>
                      {hasWifi && (
                        <CardRow
                          icon="wifi"
                          title={wifi ? `Wi-Fi: ${wifi.network}` : 'Wi-Fi'}
                          sub={
                            !wifi ? (
                              'Ask your host for the network and password'
                            ) : wifi.password ? (
                              <>
                                Password <b className={s.pw}>{wifi.password}</b>
                              </>
                            ) : (
                              'No password needed'
                            )
                          }
                          action={
                            wifi?.password ? <CopyButton text={wifi.password} label="Copy" className={s.link} /> : undefined
                          }
                        />
                      )}
                      {first.length > 0 && <CardRow icon="book" title="House rules" sub={rulesInBrief} href="#stay-rules" />}
                      {host.phone && (
                        <CardRow
                          icon="phone"
                          title={`Call ${host.name ?? 'your host'}`}
                          sub={host.phone}
                          href={telOf(host.phone)}
                        />
                      )}
                      {/* Every stay so far is in India (the charges are in rupees), where 112 reaches all three services. */}
                      <CardRow icon="firstaid" title="Emergency" sub="Call 112 for police, fire or an ambulance" href="tel:112" />
                    </ul>
                  </>
                )}
                {source && (
                  <>
                    <a
                      className={s.primary}
                      href={source.url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Open listing
                      <StayIcon name="external" />
                    </a>
                    <p className={s.cardFoot}>
                      {stay.mock
                        ? `Demo timings, Wi-Fi, address, reviews, Instagram and other stays shown for preview. Photos from ${source.name}.`
                        : `Details and photos from the public listing on ${source.name}.`}
                    </p>
                  </>
                )}
                {noteInCard && (
                  <div className={s.host}>
                    <div className={s.hostRow}>
                      <span className={s.avatar} aria-hidden="true">
                        <StayIcon name="person" />
                      </span>
                      <p className={s.hostTitle}>A note from your host</p>
                    </div>
                    <p className={s.note}>{host.note}</p>
                  </div>
                )}
              </div>
            </aside>
          )}
        </div>

        {location && (
          <section id="stay-where" className={s.sec} aria-labelledby="stay-where-h">
            <h2 id="stay-where-h" className={s.h2}>
              Where you’ll be
            </h2>
            <StayMap location={location} />
            <p className={s.whereName}>{location.label}</p>
            {location.summary && <p className={s.whereText}>{location.summary}</p>}
            {stay.address && (
              <div className={s.whereAddr}>
                <div>
                  <span className={s.whereAddrLabel}>Address for cabs &amp; delivery</span>
                  <p className={s.whereAddrText}>{stay.address}</p>
                </div>
                <CopyButton text={stay.address} label="Copy" className={s.link} />
              </div>
            )}
            {!location.exact && (
              <p className={s.whereNote}>
                The map shows the area the home is in, not the home itself. Distances on this page are in a straight line
                from the middle of it.
              </p>
            )}
          </section>
        )}

        {trips.map((group) => (
          <PlaceCarousel key={group.topic} group={group} home={home} />
        ))}

        {host.name && (
          <section id="stay-host" className={s.sec} aria-labelledby="stay-host-h">
            <h2 id="stay-host-h" className={s.h2}>
              Meet your host
            </h2>
            <div className={s.hostGrid}>
              <div>
                <div className={s.hostCard}>
                  <div className={s.hostId}>
                    <span className={`${s.avatar} ${s.avatarLg}`} aria-hidden="true">
                      {initial}
                    </span>
                    <p className={s.hostName}>{host.name}</p>
                    <p className={s.hostRole}>Host</p>
                  </div>
                  {years ? (
                    <p className={s.stat}>
                      <b>{years[1]}</b>
                      <span>{years[2].charAt(0).toUpperCase() + years[2].slice(1)}</span>
                    </p>
                  ) : (
                    host.since && <p className={s.stat}>{host.since}</p>
                  )}
                </div>
                {!!host.about?.length && (
                  <ul className={s.hostAbout}>
                    {host.about.map((line) => (
                      <li key={line}>
                        <StayIcon name="globe" />
                        {line}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div className={s.hostMore}>
                {(host.responseRate || host.responseTime) && (
                  <>
                    <h3 className={s.h3}>Host details</h3>
                    {host.responseRate && <p>Response rate: {host.responseRate}</p>}
                    {host.responseTime && <p>Responds {host.responseTime.toLowerCase()}</p>}
                  </>
                )}
                {host.phone && (
                  <a className={s.btnGrey} href={telOf(host.phone)}>
                    Call {host.name}
                  </a>
                )}
                {host.note && <p className={s.note}>{host.note}</p>}
              </div>
            </div>
            {(!!host.otherStays?.length || host.profileUrl) && (
              <div id="stay-more-stays" className={s.otherStaysWrap}>
                <div className={s.socialHeadRow}>
                  <div>
                    <h3 className={s.otherStaysTitle}>More stays by {host.name}</h3>
                    <p className={s.otherStaysSub}>
                      Planning another trip? Explore other homes hosted by {host.name}.
                    </p>
                  </div>
                  {stay.mock && <span className={s.mockBadge}>Sample preview</span>}
                </div>
                {!!host.otherStays?.length && (
                  <ul className={s.otherStaysGrid}>
                    {host.otherStays.map((prop) => {
                      const external = prop.url.startsWith('https://');
                      return (
                        <li key={prop.name}>
                          <a
                            className={s.otherStayCard}
                            href={prop.url}
                            target={external ? '_blank' : undefined}
                            rel={external ? 'noopener noreferrer' : undefined}
                            aria-label={`${prop.name}, ${prop.area}${external ? '. Opens listing' : ''}`}
                          >
                            <span className={`${s.media} ${s.mediaWide}`}>
                              {prop.photo ? (
                                <img
                                  src={photoSrc(prop.photo, 720)}
                                  srcSet={photoSrcSet(prop.photo)}
                                  sizes="(min-width: 744px) 33vw, 78vw"
                                  alt={prop.photo.alt ?? ''}
                                  loading="lazy"
                                  decoding="async"
                                />
                              ) : (
                                <span className={s.mediaIcon}>
                                  <StayIcon name="home" />
                                </span>
                              )}
                              {prop.tag && <span className={s.chip}>{prop.tag}</span>}
                            </span>
                            <span className={s.cardName}>{prop.name}</span>
                            <span className={s.cardMeta}>{prop.area}</span>
                            {prop.facts && <span className={s.cardMeta}>{prop.facts}</span>}
                            <span className={s.otherStayLink}>
                              Explore stay
                              <StayIcon name={external ? 'external' : 'chevron'} />
                            </span>
                          </a>
                        </li>
                      );
                    })}
                  </ul>
                )}
                {host.profileUrl && (
                  <div className={s.otherStaysFoot}>
                    <a className={s.btn} href={host.profileUrl} target="_blank" rel="noopener noreferrer">
                      View host on {source?.name ?? 'listing site'}
                      <StayIcon name="external" />
                    </a>
                  </div>
                )}
              </div>
            )}
          </section>
        )}

        <section id="stay-know" className={s.sec} aria-labelledby="stay-know-h">
          <h2 id="stay-know-h" className={s.h2}>
            Things to know
          </h2>
          <div className={s.know}>
            {!!stay.safety?.length && (
              <div>
                <StayIcon name="shield" className={s.knowIcon} />
                <h3 className={s.h3}>Safety & property</h3>
                <ul className={s.knowList}>
                  {stay.safety.slice(0, 3).map((item) => (
                    <li key={item.title}>{item.title}</li>
                  ))}
                </ul>
                <ShowMore label="Show more" title="Safety & property">
                  <p className={s.lede}>What the listing says, and doesn’t, about safety in the home.</p>
                  <RuleList items={stay.safety} />
                </ShowMore>
              </div>
            )}
            <div>
              <StayIcon name="phone" className={s.knowIcon} />
              <h3 className={s.h3}>In an emergency</h3>
              <ul className={s.knowList}>
                <li>Police, fire and ambulance, anywhere in India</li>
              </ul>
              <a className={s.more} href="tel:112">
                <span>Call 112</span>
                <StayIcon name="chevron" />
              </a>
            </div>
          </div>
        </section>
      </main>

      <footer className={s.foot}>
        <div className={s.footIn}>
          <p className={s.mark}>
            <StayIcon name="home" />
            Guest guide
          </p>
          {stay.mock && source && (
            <p className={s.footNote}>
              A mock-up of a guest guide, made from the public listing on {source.name} to try this page out. Not made by
              or affiliated with {source.name}.
            </p>
          )}
          {(source || location || credits.length > 0) && (
            <ul className={s.footList}>
              {source && (
                <li>
                  Listing details and photos:{' '}
                  <a href={source.url} target="_blank" rel="noopener noreferrer">
                    the listing on {source.name}
                  </a>
                </li>
              )}
              {location && (
                <li>
                  Map:{' '}
                  <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">
                    © OpenStreetMap contributors
                  </a>
                </li>
              )}
              {nearby.length > 0 && (
                <li>Places nearby: OpenStreetMap, the listing’s own landmarks and local restaurant listings.</li>
              )}
              {credits.length > 0 && (
                <li>
                  <details className={s.credits}>
                    <summary>Photo credits for places nearby</summary>
                    <ul className={s.footList}>
                      <li>
                        A photo marked “Representative image” shows a dish or scene like the place’s, not the place
                        itself. One marked with another place’s name was taken there.
                      </li>
                      {credits.map(({ place, credit, standIn }) => {
                        const deed = licenceUrl(credit.license);
                        return (
                          <li key={place}>
                            Photo {standIn ? 'for' : 'of'} {place}:{' '}
                            <a href={credit.url} target="_blank" rel="noopener noreferrer">
                              {credit.author}
                            </a>
                            ,{' '}
                            {deed ? (
                              <a href={deed} target="_blank" rel="noopener noreferrer">
                                {credit.license}
                              </a>
                            ) : (
                              credit.license
                            )}
                            , via Wikimedia Commons
                          </li>
                        );
                      })}
                    </ul>
                  </details>
                </li>
              )}
            </ul>
          )}
        </div>
      </footer>
    </div>
  );
}
