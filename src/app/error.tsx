'use client'

import RouteError from '@/components/ui/RouteError'

export default function Error(props: { error: Error; reset: () => void }) {
  return <RouteError {...props} fallback="An unexpected error occurred. Please try again." />
}
