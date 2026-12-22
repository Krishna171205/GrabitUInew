import type { StayPhoto } from '@/content/stays';

// The listing site's image host resizes a photo to the width asked for in ?im_w=.
const RESIZES = 'https://a0.muscache.com/';
const WIDTHS = [320, 480, 720, 960, 1200, 1440];

/** The photo about `width` pixels wide, where its host can resize it; otherwise as it is. */
export const photoSrc = (photo: StayPhoto, width: number) =>
  photo.src.startsWith(RESIZES) ? `${photo.src}?im_w=${width}` : photo.src;

/** Every width the host offers, for srcSet; undefined where there is only the one. */
export const photoSrcSet = (photo: StayPhoto) =>
  photo.src.startsWith(RESIZES) ? WIDTHS.map((w) => `${photo.src}?im_w=${w} ${w}w`).join(', ') : undefined;
