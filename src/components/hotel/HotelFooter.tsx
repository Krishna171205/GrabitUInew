import type { Hotel, HotelPhoto } from '@/content/hotels';
import s from './hotel.module.css';

export interface PhotoCredit {
  /** What the photo is on the page: a place or a dish. */
  name: string;
  photo: HotelPhoto;
}

/** The photos among these things, each once, in order. */
export function photosOf(things: readonly { name: string; photo?: HotelPhoto }[]): PhotoCredit[] {
  const seen = new Set<string>();
  return things.flatMap((thing) => {
    if (!thing.photo || seen.has(thing.photo.src)) return [];
    seen.add(thing.photo.src);
    return [{ name: thing.name, photo: thing.photo }];
  });
}

/** "CC BY-SA 4.0" → its deed on creativecommons.org; "CC0" → the public domain dedication. */
export function licenceUrl(licence: string) {
  if (licence === 'CC0') return 'https://creativecommons.org/publicdomain/zero/1.0/';
  const m = /^CC (BY(?:-[A-Z]{2})*) (\d\.\d)$/.exec(licence);
  return m ? `https://creativecommons.org/licenses/${m[1].toLowerCase()}/${m[2]}/` : undefined;
}

/** The foot of a page of the guide: what's a sample, where the facts come from, and who took the photos. */
export function HotelFooter({
  hotel,
  photos,
  sources = true,
}: {
  hotel: Hotel;
  photos: PhotoCredit[];
  /** The researched facts' sources, on the pages that show those facts. */
  sources?: boolean;
}) {
  return (
    <footer className={s.footer}>
      <div className={s.footIn}>
        <p className={s.footName}>
          {hotel.name} <span>· {hotel.area}</span>
        </p>
        {hotel.mock && (
          <p className={s.footSample}>
            <strong>This is a sample.</strong> {hotel.name} isn’t a real hotel. Its name, address, times, Wi-Fi,
            extensions, restaurants, menu, prices, services and rules are examples, there to show how a hotel’s guide
            could look. Orders, requests and messages stay on this phone and aren’t sent anywhere.
            {sources && ` The ${hotel.city} facts, places, distances and helplines are real, from the sources below.`}
          </p>
        )}
        {sources && (
          <>
            <h2 className={s.footTitle}>Sources</h2>
            <ul className={s.sources}>
              {hotel.sources.map((source) => (
                <li key={source.url}>
                  <a href={source.url} target="_blank" rel="noopener noreferrer">
                    {source.name}
                  </a>{' '}
                  <span>· {source.for}</span>
                </li>
              ))}
            </ul>
          </>
        )}
        {photos.length > 0 && (
          <details className={s.credits}>
            <summary>Photo credits ({photos.length})</summary>
            <ul>
              {photos.map(({ name, photo }) => {
                const deed = licenceUrl(photo.credit.license);
                return (
                  <li key={photo.src}>
                    {name}:{' '}
                    <a href={photo.credit.url} target="_blank" rel="noopener noreferrer">
                      photo
                    </a>{' '}
                    by {photo.credit.author},{' '}
                    {deed ? (
                      <a href={deed} target="_blank" rel="noopener noreferrer license">
                        {photo.credit.license}
                      </a>
                    ) : (
                      photo.credit.license
                    )}
                  </li>
                );
              })}
            </ul>
          </details>
        )}
      </div>
    </footer>
  );
}
