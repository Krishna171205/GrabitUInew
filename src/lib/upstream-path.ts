// Next decodes each dynamic route segment, so `..%2Fadmin` arrives as the one segment
// `../admin`. Joined raw into the backend URL, fetch() then normalises the dot-segments away
// and the request lands outside the route it came through, with the caller's token attached.
// Encoding each segment keeps it one segment (`/`, `?`, `#` and `\` can't escape), and a
// segment that is only dots is refused because encoding leaves dots alone.
export function upstreamPath(segments: string[]): string | null {
  if (segments.some((s) => s === '' || s === '.' || s === '..')) return null;
  return segments.map(encodeURIComponent).join('/');
}
