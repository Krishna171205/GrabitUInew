import type { Metadata, Viewport } from 'next';
import { notFound } from 'next/navigation';
import { STAYS, stayBySlug, type Stay } from '@/content/stays';
import { canonicalUrl } from '@/lib/seo';
import { StayIcon } from '@/components/stay/StayIcon';
import { CopyButton, ShareButton } from '@/components/stay/StayButtons';
import s from '@/components/stay/stay.module.css';

// A fixed list of homes, each prerendered; any other slug is a 404.
export const dynamicParams = false;

export function generateStaticParams() {
  return STAYS.map((stay) => ({ slug: stay.slug }));
}

// White browser chrome to match the page, not the app's off-white.
export const viewport: Viewport = { themeColor: '#ffffff' };

const titleOf = (stay: Stay | undefined) => (stay?.name ? `${stay.name} · Guest guide` : 'Guest guide');

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const stay = stayBySlug(slug);
  const title = titleOf(stay);
  const description = stay?.nearby?.length
    ? 'House rules, a note from your host and places nearby.'
    : 'House rules and a note from your host.';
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

function Fact({ label, value }: { label: string; value?: string }) {
  return (
    <div className={s.cell}>
      <span className={s.lbl}>{label}</span>
      <span className={s.val}>{value ?? 'Ask your host'}</span>
    </div>
  );
}

export default async function StayPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const stay = stayBySlug(slug);
  if (!stay) notFound();

  const { host, wifi } = stay;
  const hasTimes = !!(stay.checkIn || stay.checkOut);
  const hasFacts = hasTimes || !!wifi;
  const hasCard = hasFacts || !!host.phone || !!host.note;

  return (
    <div className={s.page}>
      <div className={s.wrap}>
        <header className={s.head}>
          <div>
            <h1 className={s.title}>{stay.name ?? 'Welcome'}</h1>
            <p className={s.sub}>{stay.area ?? 'Your guest guide'}</p>
          </div>
          <ShareButton title={titleOf(stay)} />
        </header>

        <div className={s.grid}>
          {hasCard && (
            <aside className={s.aside}>
              <div className={s.card}>
                {hasFacts && (
                  <div className={s.box}>
                    {hasTimes && (
                      <div className={s.boxRow}>
                        <Fact label="Check-in" value={stay.checkIn} />
                        <Fact label="Checkout" value={stay.checkOut} />
                      </div>
                    )}
                    {wifi && (
                      <div className={`${s.cell} ${s.wifi}`}>
                        <div>
                          <span className={s.lbl}>Wi-Fi</span>
                          <span className={s.val}>{wifi.network}</span>
                          {wifi.password && (
                            <span className={s.val}>
                              Password <b className={s.pw}>{wifi.password}</b>
                            </span>
                          )}
                        </div>
                        {wifi.password && <CopyButton text={wifi.password} label="Copy" className={s.link} />}
                      </div>
                    )}
                  </div>
                )}
                {host.phone && (
                  <a className={s.primary} href={`tel:${host.phone.replace(/[^\d+]/g, '')}`}>
                    <StayIcon name="phone" />
                    Call your host
                  </a>
                )}
                {host.note && (
                  <div className={s.host}>
                    <div className={s.hostRow}>
                      <span className={s.avatar} aria-hidden="true">
                        {host.name ? host.name.trim().charAt(0).toUpperCase() : <StayIcon name="person" />}
                      </span>
                      <div>
                        <p className={s.hostTitle}>A note from your host</p>
                        {host.name && <p className={s.hostSub}>{host.name}</p>}
                      </div>
                    </div>
                    <p className={s.note}>{host.note}</p>
                  </div>
                )}
              </div>
            </aside>
          )}

          <main className={s.content}>
            <section className={s.sec} aria-labelledby="stay-rules">
              <h2 id="stay-rules" className={s.h2}>
                House rules
              </h2>
              <p className={s.lede}>A few things your host asks of every guest.</p>
              {stay.rules.map((group) => (
                <div key={group.heading} className={s.group}>
                  <h3 className={s.h3}>{group.heading}</h3>
                  <ul className={s.list}>
                    {group.items.map((rule) => (
                      <li key={rule.title} className={s.item}>
                        <StayIcon name={rule.icon} className={s.icon} />
                        <div>
                          <p className={s.itemTitle}>{rule.title}</p>
                          {rule.detail && <p className={s.itemDetail}>{rule.detail}</p>}
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </section>

            {stay.address && (
              <section className={s.sec} aria-labelledby="stay-address">
                <h2 id="stay-address" className={s.h2}>
                  Address
                </h2>
                <p className={s.addr}>{stay.address}</p>
                <div className={s.btns}>
                  <a
                    className={s.btn}
                    href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(stay.address)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Get directions
                  </a>
                  <CopyButton text={stay.address} label="Copy address" className={s.btn} />
                </div>
              </section>
            )}

            {stay.nearby?.map((group) => (
              <section key={group.heading} className={s.sec} aria-label={group.heading}>
                <h2 className={s.h2}>{group.heading}</h2>
                <ul className={s.places}>
                  {group.places.map((place) => (
                    <li key={place.name}>
                      <a className={s.place} href={place.maps} target="_blank" rel="noopener noreferrer">
                        <span className={s.tile}>
                          <StayIcon name={group.icon} />
                        </span>
                        <span className={s.placeTxt}>
                          <span className={s.placeName}>{place.name}</span>
                          <span className={s.placeMeta}>{[place.kind, place.distance].filter(Boolean).join(' · ')}</span>
                          {place.note && <span className={s.placeNote}>{place.note}</span>}
                        </span>
                      </a>
                    </li>
                  ))}
                </ul>
              </section>
            ))}

            {/* Every stay so far is in India (the charges are in rupees), where 112 reaches all three services. */}
            <section className={s.sec} aria-labelledby="stay-sos">
              <h2 id="stay-sos" className={s.h2}>
                In an emergency
              </h2>
              <a className={s.row} href="tel:112">
                <StayIcon name="phone" className={s.icon} />
                <div>
                  <p className={s.itemTitle}>Call 112</p>
                  <p className={s.itemDetail}>Police, fire and ambulance, anywhere in India</p>
                </div>
                <StayIcon name="chevron" className={s.chev} />
              </a>
            </section>
          </main>
        </div>
      </div>
    </div>
  );
}
