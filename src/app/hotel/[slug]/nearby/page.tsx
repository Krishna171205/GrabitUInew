import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { hotelBySlug } from '@/content/hotels';
import { hotelMetadata } from '@/lib/hotel/meta';
import { awayFrom } from '@/lib/hotel/places';
import { DriverCard } from '@/components/hotel/DriverCard';
import { FloatBar } from '@/components/hotel/FloatBar';
import { HotelFooter, photosOf } from '@/components/hotel/HotelFooter';
import { HotelMap } from '@/components/hotel/HotelMap';
import { HotelNav } from '@/components/hotel/HotelNav';
import { HotelTop } from '@/components/hotel/HotelTop';
import { PlaceCard, PlaceRow } from '@/components/hotel/Places';
import s from '@/components/hotel/hotel.module.css';

export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const hotel = hotelBySlug(slug);
  const where = hotel?.location.label ?? 'the hotel';
  return hotelMetadata(slug, {
    path: 'nearby',
    title: `Around ${where}`,
    description: `Places to eat, things to do, shopping, essentials and day trips around ${where}, with a map.`,
  });
}

/** The id of a group's section, which the home screen's tabs link to: /nearby#places-eat. */
const sectionId = (topic: string) => `places-${topic}`;

export default async function NearbyPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const hotel = hotelBySlug(slug);
  if (!hotel) notFound();
  const base = `/hotel/${hotel.slug}`;
  const away = (place: (typeof hotel.nearby)[number]['places'][number]) => awayFrom(hotel.location.at, place);

  return (
    <>
      <HotelTop title={`Around ${hotel.location.label}`} back={base} backLabel={`Back to ${hotel.name}`} />
      <main className={s.inner}>
        <HotelMap location={hotel.location} name={hotel.name} />
        <DriverCard />
        <p className={s.note}>
          {hotel.location.exact
            ? 'Walks are timed from the hotel, roughly; further places are a straight-line distance.'
            : `Walks are timed from the middle of ${hotel.location.label}, roughly; further places are a straight-line distance.`}{' '}
          Tap a place for directions.
        </p>

        <HotelNav
          label="Places"
          items={hotel.nearby.map((group) => ({ id: sectionId(group.topic), label: group.heading }))}
        />

        {hotel.nearby.map((group) => (
          <section
            key={group.topic}
            id={sectionId(group.topic)}
            className={s.section}
            aria-labelledby={`${sectionId(group.topic)}-title`}
          >
            <h2 id={`${sectionId(group.topic)}-title`} className={`${s.h2} ${s.secHead}`}>
              {group.heading}
            </h2>
            {group.topic === 'essentials' ? (
              <ul className={s.placeList}>
                {group.places.map((place) => (
                  <PlaceRow key={place.name} place={place} away={away(place)} icon={group.icon} />
                ))}
              </ul>
            ) : (
              <ul className={s.cards}>
                {group.places.map((place) => (
                  <li key={place.name}>
                    <PlaceCard place={place} away={away(place)} icon={group.icon} />
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </main>
      <HotelFooter hotel={hotel} photos={photosOf(hotel.nearby.flatMap((group) => group.places))} />
      <FloatBar />
    </>
  );
}
