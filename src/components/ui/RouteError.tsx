'use client'

import { useEffect, useState } from 'react'
import * as Sentry from '@sentry/nextjs'

const RELOAD_KEY = 'gb:chunk-reload-at'
const RELOAD_COOLDOWN_MS = 10_000

// A dropped connection (or a deploy that replaced the build) leaves the page
// asking for a JS chunk it can't get. reset() re-renders and asks for the same
// missing chunk, so only a full reload recovers.
function isChunkError(error: Error) {
  return (
    error.name === 'ChunkLoadError' ||
    /Loading (CSS )?chunk|dynamically imported module|Importing a module script failed/i.test(error.message)
  )
}

// Timestamp, not a flag: blocks a reload loop when the chunk keeps failing,
// but still lets a later failure in the same session recover by itself.
function reloadedRecently() {
  try {
    return Date.now() - Number(sessionStorage.getItem(RELOAD_KEY) ?? 0) < RELOAD_COOLDOWN_MS
  } catch {
    return true
  }
}

function reload() {
  try {
    sessionStorage.setItem(RELOAD_KEY, String(Date.now()))
  } catch {}
  window.location.reload()
}

export default function RouteError({
  error,
  reset,
  fallback,
  className = 'min-h-screen bg-surface',
  icon = '☕',
}: {
  error: Error
  reset: () => void
  fallback: string
  className?: string
  icon?: string
}) {
  const chunk = isChunkError(error)
  const [offline, setOffline] = useState(false)

  useEffect(() => {
    Sentry.captureException(error)
    if (!chunk) return
    if (navigator.onLine && !reloadedRecently()) return reload()

    setOffline(!navigator.onLine)
    const onOffline = () => setOffline(true)
    window.addEventListener('online', reload)
    window.addEventListener('offline', onOffline)
    return () => {
      window.removeEventListener('online', reload)
      window.removeEventListener('offline', onOffline)
    }
  }, [error, chunk])

  const title = !chunk ? 'Something went wrong' : offline ? "You're offline" : 'Weak connection'
  const body = !chunk
    ? fallback
    : offline
      ? "We'll reload the page as soon as you're back online."
      : "Part of the page didn't load. Check your signal and try again."

  return (
    <div className={`${className} flex flex-col items-center justify-center px-6 text-center`}>
      <div className="text-4xl mb-4">{icon}</div>
      <h2 className="text-xl font-bold text-on-surface mb-2">{title}</h2>
      <p className="text-sm text-on-surface-variant mb-6 max-w-xs">{body}</p>
      <button
        onClick={chunk ? reload : reset}
        className="bg-primary text-white px-6 py-3 rounded-full font-bold text-sm"
      >
        Try again
      </button>
    </div>
  )
}
