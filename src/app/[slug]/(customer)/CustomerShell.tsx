'use client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { isOutletHost } from '@/lib/cafeSkin';
import SafariEdges from '@/components/gb/SafariEdges';
import { SkinProvider } from '@/lib/skinContext';

export default function CustomerShell({ skin, children }: { skin: string | null; children: React.ReactNode }) {
  const [queryClient] = useState(
    () => new QueryClient({
      defaultOptions: { queries: { staleTime: 5 * 60 * 1000 } }
    })
  );
  const [outlet, setOutlet] = useState(false);
  useEffect(() => setOutlet(isOutletHost(window.location.host)), []);
  return (
    <QueryClientProvider client={queryClient}>
      <SkinProvider value={skin}>
        {outlet && <SafariEdges />}
        <div className="gb-app" data-cafe={skin ?? undefined}>
          {/* Phone column by default. A screen that has a desktop layout marks itself
              .gb-wide and the shell lets go of the cap (see globals.css). */}
          <div className="gb-cust-shell">
            {children}
          </div>
        </div>
      </SkinProvider>
    </QueryClientProvider>
  );
}
