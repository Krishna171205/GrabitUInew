import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { hotelBySlug } from '@/content/hotels';
import { hotelMetadata } from '@/lib/hotel/meta';
import { HotelTop } from '@/components/hotel/HotelTop';
import { RequestsView } from '@/components/hotel/RequestsView';
import s from '@/components/hotel/hotel.module.css';

export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  return hotelMetadata(slug, {
    path: 'requests',
    title: 'Your requests',
    description: 'Where your orders and requests have got to, and a line to the front desk.',
  });
}

export default async function RequestsPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const hotel = hotelBySlug(slug);
  if (!hotel) notFound();

  return (
    <>
      <HotelTop title="Your requests" back={`/hotel/${hotel.slug}`} backLabel={`Back to ${hotel.name}`} />
      <main className={s.inner}>
        <RequestsView />
      </main>
    </>
  );
}
