import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import MockupGallery from '@/components/mockups/MockupGallery';

export const metadata: Metadata = {
  title: 'Cafe Storefront Mockups',
  robots: { index: false, follow: false },
};

export default function MockupsPage() {
  // A design gallery built on the local mock catalog: for development only, so not served in production.
  if (process.env.NODE_ENV === 'production') notFound();
  return <MockupGallery />;
}
