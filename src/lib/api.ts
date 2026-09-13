// One place for every call that goes straight to the Grabit API.
//
// Most client components do NOT belong here: they call `/api/proxy/grabit/...`, which
// attaches the auth cookie server-side and is bounded by its own timeout. This module is
// for the calls that reach the API directly, which is every server component plus the two
// login screens (they run before any cookie exists).
//
// It exists for three measured reasons:
//
//   1. Timeouts. 150 of this app's 154 fetches had none. A server component awaiting a
//      hung fetch holds the request until the platform kills it; in the browser it is a
//      spinner that never resolves, on a phone, in a cafe, on bad wifi.
//   2. `NEXT_PUBLIC_API_URL` is absent during `next build`, where a bare template string
//      produces `undefined/api/grabit/cafes` and fails the build. Four call sites had
//      each grown their own guard for this. Now it is checked once.
//   3. `r.ok ? r.json() : null` was written out by hand at every site, so an API error
//      and an empty result were indistinguishable to the caller.

const BASE = process.env.NEXT_PUBLIC_API_URL;

// Long enough for the API's own slowest dependency call (it bounds its outbound HTTP at
// 15s), short enough that a page does not sit blank for the better part of a minute.
// Reads here are small JSON round trips well inside it; the OTP sends are the exception
// and pass a longer one explicitly, because those wait on an SMS provider.
const DEFAULT_TIMEOUT_MS = 10_000;

/** The API's error body: see ErrorResponse in preorderservice (snake_case on the wire). */
type ApiErrorBody = { error?: string; code?: string; invalid_item_ids?: number[] };

export class ApiError extends Error {
  /** 0 when the request never produced a response (timeout, DNS, connection refused). */
  readonly status: number;
  readonly code: string | null;
  readonly body: ApiErrorBody | null;

  constructor(status: number, message: string, body: ApiErrorBody | null = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = body?.code ?? null;
    this.body = body;
  }
}

export type ApiInit = RequestInit & {
  /** Overrides the default. Ignored when the caller supplies its own `signal`. */
  timeoutMs?: number;
};

/**
 * `fetch` against the API base, with a timeout.
 *
 * A caller that passes its own `signal` owns cancellation entirely and gets no timeout
 * added, so the two can never race each other.
 *
 * Next strips the signal when it revalidates a stale cache entry in the background (see
 * `isStale` in its patch-fetch), so passing one does not opt the request out of the data
 * cache: `next: { revalidate }` keeps working exactly as before.
 */
export async function apiFetch(path: string, init: ApiInit = {}): Promise<Response> {
  // Checked before fetch is called, not by letting the request fail, and that ordering is
  // load-bearing. Without the base URL the template below reads
  // "undefined/api/grabit/cafes"; Next's fetch instrumentation for `next: { revalidate }`
  // does not honour an abort signal on a malformed URL during `next build`'s static
  // generation, so the promise never settles at all and the build hangs forever rather
  // than failing. Reproduced against the exact env CI builds with, where the var is
  // genuinely unset. Not calling fetch is what bounds it; a timeout cannot.
  if (!BASE) {
    throw new ApiError(0, 'NEXT_PUBLIC_API_URL is not set');
  }
  const { timeoutMs, signal, ...rest } = init;
  try {
    return await fetch(`${BASE}${path}`, {
      ...rest,
      signal: signal ?? AbortSignal.timeout(timeoutMs ?? DEFAULT_TIMEOUT_MS),
    });
  } catch (e) {
    // AbortSignal.timeout aborts with a TimeoutError; a real cancellation is AbortError.
    const timedOut = e instanceof DOMException && e.name === 'TimeoutError';
    throw new ApiError(0, timedOut ? `Timed out after ${timeoutMs ?? DEFAULT_TIMEOUT_MS}ms` : 'Network error');
  }
}

/** Parsed JSON, or an ApiError carrying the API's own message. */
export async function apiJson<T>(path: string, init: ApiInit = {}): Promise<T> {
  const res = await apiFetch(path, init);
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as ApiErrorBody | null;
    throw new ApiError(res.status, body?.error ?? res.statusText, body);
  }
  return res.json() as Promise<T>;
}

/**
 * Parsed JSON, or `fallback` if anything at all goes wrong: a non-2xx, a timeout, an
 * unparseable body, or no `NEXT_PUBLIC_API_URL` during the build.
 *
 * This is the shape most of the page loads here actually want. A cafe list that renders
 * empty is a worse day than one that renders, but it is a much better day than a page
 * that throws, and it is what every call site was already hand-rolling.
 */
export async function apiJsonOr<T>(path: string, fallback: T, init: ApiInit = {}): Promise<T> {
  try {
    return await apiJson<T>(path, init);
  } catch {
    return fallback;
  }
}

/** Bearer header for the server components that read a token out of `cookies()`. */
export function authHeader(token: string | undefined): Record<string, string> {
  return token ? { Authorization: `Bearer ${token}` } : {};
}
