import type { Metadata } from 'next';
import { hotelBySlug } from '@/content/hotels';
import { canonicalUrl } from '@/lib/seo';

/**
 * The metadata for a page of a hotel's guide. The guide is for guests holding the link, so
 * search engines are asked to leave it out. `page` is a page under the guide's home.
 */
export function hotelMetadata(slug: string, page?: { path: string; title: string; description: string }): Metadata {
  const hotel = hotelBySlug(slug);
  const name = hotel?.name ?? 'Hotel';
  const title = page ? `${page.title} · ${name}` : `${name} · Guest directory`;
  const description =
    page?.description ??
    (hotel
      ? `Settle in, order food to your room, ask the team for anything and find your way around ${hotel.area}.`
      : 'A hotel guest directory.');
  const url = canonicalUrl(`/hotel/${slug}${page ? `/${page.path}` : ''}`);
  return {
    title: { absolute: title },
    description,
    robots: { index: false, follow: false },
    alternates: { canonical: url },
    openGraph: { type: 'website', url, title, description },
  };
}
