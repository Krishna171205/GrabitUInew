import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { hotelBySlug } from '@/content/hotels';
import { hotelMetadata } from '@/lib/hotel/meta';
import { DiningMenu } from '@/components/hotel/DiningMenu';
import { HotelFooter, photosOf } from '@/components/hotel/HotelFooter';
import { HotelTop } from '@/components/hotel/HotelTop';
import s from '@/components/hotel/hotel.module.css';

export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  return hotelMetadata(slug, {
    path: 'dining',
    title: 'In-room dining',
    description: 'The in-room menu: order to your room, now or for later, and add it to your room bill.',
  });
}

export default async function DiningPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const hotel = hotelBySlug(slug);
  if (!hotel?.menu) notFound();
  const base = `/hotel/${hotel.slug}`;
  const dishes = hotel.menu.sections.flatMap((section) => section.dishes);

  return (
    <>
      <HotelTop title="In-room dining" back={base} backLabel={`Back to ${hotel.name}`} />
      <main className={s.inner}>
        <DiningMenu />
      </main>
      <HotelFooter hotel={hotel} photos={photosOf(dishes)} sources={false} />
    </>
  );
}
