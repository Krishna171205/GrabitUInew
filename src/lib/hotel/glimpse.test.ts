import { describe, expect, it } from 'vitest';
import { HOTELS, type Hotel } from '@/content/hotels';
import { toMinutes } from './hours';
import { glimpseOf, glimpsePhotos, type GlimpseSlide } from './glimpse';

const hotel = HOTELS.find((one) => one.slug === 'mor-kothi') as Hotel;
const nowAt = (hhmm: string | null): GlimpseSlide | undefined =>
  glimpseOf(hotel, hhmm === null ? null : toMinutes(hhmm)).find((slide) => slide.key === 'now');
const everyQuarter = Array.from({ length: 96 }, (_, i) => i * 15);

describe('the slides at the top of the guide', () => {
  it('keeps the same slides in the same order at every hour, so the carousel keeps its place', () => {
    const keys = glimpseOf(hotel, null).map((slide) => slide.key);
    expect(keys).toEqual(['dining', 'now', 'settle', 'services', 'nearby', 'ask']);
    for (const minute of everyQuarter) expect(glimpseOf(hotel, minute).map((slide) => slide.key)).toEqual(keys);
  });

  it('shows breakfast hours before the page knows the time', () => {
    expect(nowAt(null)?.title).toBe('Breakfast, 7–10:30 AM');
  });

  it('puts breakfast on in the morning, with its photo and its part of the menu', () => {
    const slide = nowAt('08:00');
    expect(slide?.title).toBe('Breakfast is on');
    expect(slide?.photo).toBeDefined();
    expect(slide?.go).toEqual({ href: 'dining#breakfast' });
  });

  it('offers late checkout in the two hours before checkout', () => {
    const slide = nowAt('11:00');
    expect(slide?.title).toBe('Checkout is at 12 noon');
    expect(slide?.go).toEqual({ request: 'late' });
  });

  it('says what is open through the rest of the day', () => {
    expect(nowAt('13:00')?.title).toBe('Lunch is on');
    expect(nowAt('17:30')?.title).toBe('Chai lounge is open');
    expect(nowAt('20:00')?.title).toBe('Dinner is on');
    expect(nowAt('23:45')?.title).toBe('Rooftop bar is open');
  });

  it('points to the kitchen in the small hours, at the dishes served at any hour', () => {
    const slide = nowAt('02:00');
    expect(slide?.title).toBe('The kitchen’s still open');
    expect(slide?.go).toEqual({ href: 'dining#any-hour' });
  });

  it('titles the services, places and requests slides from the hotel’s own lists', () => {
    const slides = glimpseOf(hotel, toMinutes('09:00'));
    const title = (key: string) => slides.find((slide) => slide.key === key)?.title;
    expect(title('services')).toBe('Gym, pool, spa and more');
    expect(title('nearby')).toMatch(/^Jantar Mantar, \d+ min walk$/);
    expect(title('ask')).toBe('Towels, toiletries or pillows?');
  });

  it('gives every slide its words, an action and somewhere real to go', () => {
    const requests = new Set(hotel.requests.map((type) => type.id));
    for (const minute of everyQuarter)
      for (const slide of glimpseOf(hotel, minute)) {
        for (const words of [slide.tag, slide.title, slide.detail, slide.action]) expect(words.trim()).not.toBe('');
        const go = slide.go;
        if ('request' in go) expect(requests.has(go.request)).toBe(true);
        if ('anchor' in go) expect(['settle', 'services', 'nearby', 'ask']).toContain(go.anchor);
        if ('href' in go) expect(go.href).toMatch(/^dining(?:#[a-z-]+)?$/);
      }
  });

  it('shows a photo on every slide, at every hour', () => {
    for (const minute of [null, ...everyQuarter])
      for (const slide of glimpseOf(hotel, minute)) expect(slide.photo, `${slide.key} at ${minute}`).toBeDefined();
  });

  it('credits every photo the slides can show, at any hour', () => {
    const credited = new Set(glimpsePhotos(hotel).flatMap((item) => (item.photo ? [item.photo.src] : [])));
    for (const minute of [null, ...everyQuarter])
      for (const slide of glimpseOf(hotel, minute)) if (slide.photo) expect(credited.has(slide.photo.src)).toBe(true);
  });
});
