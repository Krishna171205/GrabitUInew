'use client'

import RouteError from '@/components/ui/RouteError'

export default function Error(props: { error: Error; reset: () => void }) {
  return <RouteError {...props} fallback="Could not load this section. Try again." className="min-h-screen bg-zinc-50 pb-20" icon="⚠️" />
}
