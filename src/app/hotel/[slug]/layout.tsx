import type { ReactNode } from 'react';
import type { Viewport } from 'next';
import { notFound } from 'next/navigation';
import { HOTELS, hotelBySlug } from '@/content/hotels';
import { libreBaskerville } from '@/fonts/google';
import { HotelProvider } from '@/components/hotel/HotelProvider';
import s from '@/components/hotel/hotel.module.css';

// A fixed list of hotels, each prerendered with every page of its guide; any other slug is a 404.
export const dynamicParams = false;

export function generateStaticParams() {
  return HOTELS.map((hotel) => ({ slug: hotel.slug }));
}

// The browser's bar takes the guide's peacock teal.
export const viewport: Viewport = { themeColor: '#0B5D5E' };

/**
 * Around every page of a hotel's guide: its look, and the provider that holds the hotel, the
 * stay kept on this phone (room, cart, orders, requests) and the sheet for asking the team.
 */
export default async function HotelLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const hotel = hotelBySlug(slug);
  if (!hotel) notFound();
  return (
    <div className={`${s.page} ${libreBaskerville.variable}`}>
      <HotelProvider hotel={hotel}>{children}</HotelProvider>
    </div>
  );
}
