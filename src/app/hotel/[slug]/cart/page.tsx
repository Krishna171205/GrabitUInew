import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { hotelBySlug } from '@/content/hotels';
import { hotelMetadata } from '@/lib/hotel/meta';
import { DiningCart } from '@/components/hotel/DiningCart';
import { HotelTop } from '@/components/hotel/HotelTop';
import s from '@/components/hotel/hotel.module.css';

export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  return hotelMetadata(slug, {
    path: 'cart',
    title: 'Your order',
    description: 'Check your in-room dining order, choose when it comes and how to pay, and place it.',
  });
}

export default async function CartPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const hotel = hotelBySlug(slug);
  if (!hotel?.menu) notFound();

  return (
    <>
      <HotelTop title="Your order" back={`/hotel/${hotel.slug}/dining`} backLabel="Back to the menu" />
      <main className={s.inner}>
        <DiningCart />
      </main>
    </>
  );
}
