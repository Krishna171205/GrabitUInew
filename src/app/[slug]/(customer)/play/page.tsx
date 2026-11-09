'use client';
import { useRouter } from 'next/navigation';
import TableGames from '@/components/games/TableGames';

/** Reached from the table landing page; the order screen opens the same games as an overlay
 *  so its own live updates can raise the "ready" banner. */
export default function PlayPage() {
  const router = useRouter();
  return <TableGames onBack={() => router.back()} />;
}
