/**
 * The slides that move along at the top of a hotel's guide: everything it offers, at a
 * glance, each a tap away. The first that changes with the hour (breakfast, checkout, what's
 * open) follows the hotel's clock; the rest are always there.
 */
import type { Hotel, HotelIconName, HotelPhoto, HotelPlace } from '@/content/hotels';
import { formatHours, formatTime, inWindow, openLabel, toMinutes } from './hours';
import { awayFrom } from './places';

/** Where a slide goes: a page of the guide (relative to its home), a part of the home screen, or a request. */
export type GlimpseGo = { href: string } | { anchor: string } | { request: string };

export interface GlimpseSlide {
  /** Steady across the hour, so the carousel keeps its place. */
  key: string;
  tag: string;
  title: string;
  detail: string;
  /** A photo, or else the icon, drawn large on a brass card. */
  photo?: HotelPhoto;
  icon: HotelIconName;
  go: GlimpseGo;
  /** What a tap does, on the slide's button: "See the menu". */
  action: string;
}

/** "A", "A or B", "A, B or C". */
function orList(words: string[]) {
  return words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} or ${words[words.length - 1]}`;
}

/** "A", "A and B", "A, B and C". */
function andList(words: string[]) {
  return words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}`;
}

const lower = (word: string) => word.charAt(0).toLowerCase() + word.slice(1);
const upper = (word: string) => word.charAt(0).toUpperCase() + word.slice(1);

/** The photo of a dish on the hotel's in-room menu, by its id. */
function dishPhoto(hotel: Hotel, id: string | undefined): HotelPhoto | undefined {
  if (!id || !hotel.menu) return undefined;
  for (const section of hotel.menu.sections) for (const dish of section.dishes) if (dish.id === id) return dish.photo;
  return undefined;
}

/** A place worth the walk, with a photo of the place itself, for "Around you". */
function placeToShow(hotel: Hotel): HotelPlace | undefined {
  const pictured = (place: HotelPlace) => place.photo !== undefined && place.photo.caption === undefined;
  const sights = hotel.nearby.find((group) => group.topic === 'do')?.places.find(pictured);
  return sights ?? hotel.nearby.flatMap((group) => group.places).find(pictured);
}

/** The slide for this minute of the hotel's day: breakfast, checkout, what's open, or the kitchen. */
function nowSlide(hotel: Hotel, minute: number | null): GlimpseSlide {
  const food: GlimpseGo | undefined = hotel.menu ? { href: 'dining' } : undefined;
  const always: GlimpseSlide = {
    key: 'now',
    tag: 'Any time',
    title: 'Food to your room, day or night',
    detail: food ? 'Order from this guide, and track it to your door.' : `Dial ${hotel.frontDesk.dial} and we’ll help.`,
    icon: 'cloche',
    go: food ?? { anchor: 'ask' },
    action: food ? 'See the menu' : 'Ask us',
  };
  const breakfast = hotel.breakfast;
  // Before the page knows the time: breakfast's hours, true at any hour, and not a second food slide.
  if (minute === null)
    return breakfast
      ? {
          key: 'now',
          tag: 'Breakfast',
          title: `Breakfast, ${formatHours(breakfast.hours)}`,
          detail: `${breakfast.where}, or in your room`,
          photo: dishPhoto(hotel, breakfast.dish),
          icon: 'sun',
          go: food ? { href: 'dining#breakfast' } : { anchor: 'services' },
          action: food ? 'Breakfast menu' : 'See times',
        }
      : always;

  const morning = breakfast && breakfast.hours !== 'always' ? breakfast.hours.find((w) => inWindow(w, minute)) : undefined;
  if (breakfast && morning)
    return {
      key: 'now',
      tag: 'Right now',
      title: 'Breakfast is on',
      detail: `${breakfast.where} · till ${formatTime(morning.to)}. Or in your room.`,
      photo: dishPhoto(hotel, breakfast.dish),
      icon: 'sun',
      go: food ? { href: 'dining#breakfast' } : { anchor: 'services' },
      action: food ? 'Breakfast menu' : 'See times',
    };

  const out = hotel.checkOut.at ? toMinutes(hotel.checkOut.at) : null;
  const late = hotel.requests.find((type) => type.id === 'late');
  if (out !== null && late && minute >= out - 120 && minute < out)
    return {
      key: 'now',
      tag: 'Leaving today?',
      title: `Checkout is at ${hotel.checkOut.time}`,
      detail: 'Need the room a little longer? Just ask.',
      icon: 'clock',
      go: { request: late.id },
      action: 'Ask for late checkout',
    };

  for (const outlet of hotel.dining) {
    if (outlet.menu) continue;
    for (const meal of outlet.hours) {
      if (meal.open === 'always') continue;
      const window = meal.open.find((w) => inWindow(w, minute));
      if (!window) continue;
      return {
        key: 'now',
        tag: 'Open now',
        title: meal.label ? `${meal.label} is on` : `${outlet.name} is open`,
        detail: `${meal.label ? `${outlet.name}, ${lower(outlet.where)}` : outlet.where} · till ${formatTime(window.to)}`,
        photo: dishPhoto(hotel, outlet.dish),
        icon: outlet.icon,
        go: { anchor: 'services' },
        action: 'Our restaurants',
      };
    }
  }
  return { ...always, tag: 'Late night?', title: 'The kitchen’s still open', icon: 'moon' };
}

/** Everything at a glance, in order: what's on now, food to the room, settling in, services, around, and asking. */
export function glimpseOf(hotel: Hotel, minute: number | null): GlimpseSlide[] {
  const slides: GlimpseSlide[] = [];
  const inRoom = hotel.dining.find((outlet) => outlet.menu);

  if (hotel.menu && inRoom) {
    const hours = inRoom.hours[0]?.open;
    slides.push({
      key: 'dining',
      tag: 'In-room dining',
      title: 'Hungry? We’ll bring it up',
      detail: `${hours ? `Open ${formatHours(hours)} · ` : ''}${hotel.menu.eta[0]}–${hotel.menu.eta[1]} min to your door`,
      photo: dishPhoto(hotel, inRoom.dish),
      icon: 'cloche',
      go: { href: 'dining' },
      action: 'See the menu',
    });
  }

  slides.push(nowSlide(hotel, minute));

  const wifi = hotel.wifi;
  slides.push({
    key: 'settle',
    tag: 'Just checked in?',
    title: wifi ? `Wi-Fi: ${wifi.network}` : 'The first few things',
    detail: wifi?.how ?? 'Power, the phone, the safe: ticked off as you go.',
    icon: wifi ? 'wifi' : 'key',
    go: { anchor: 'settle' },
    action: 'Settle in',
  });

  const timed = hotel.services.filter((item) => item.open !== undefined);
  if (timed.length > 0) {
    const shown = timed.slice(0, 3);
    const names = shown.map((item) => lower(item.title));
    slides.push({
      key: 'services',
      tag: 'Hotel services',
      title: upper(hotel.services.length > shown.length ? `${names.join(', ')} and more` : andList(names)),
      detail: shown
        .slice(0, 2)
        .map((item) => {
          const hours = item.open ?? 'always';
          return `${item.title} ${minute === null ? formatHours(hours) : lower(openLabel(hours, minute).label)}`;
        })
        .join(' · '),
      icon: shown.find((item) => item.request)?.icon ?? shown[0].icon,
      go: { anchor: 'services' },
      action: 'See services',
    });
  }

  const place = placeToShow(hotel);
  if (place) {
    const away = awayFrom(hotel.location.at, place);
    slides.push({
      key: 'nearby',
      tag: 'Around you',
      title: away ? `${place.name}, ${away}` : place.name,
      detail: 'Places to eat, sights and shopping close by',
      photo: place.photo,
      icon: 'pin',
      go: { anchor: 'nearby' },
      action: 'Explore',
    });
  }

  const quick = hotel.requests.filter((type) => type.quick).slice(0, 3);
  if (quick.length > 0)
    slides.push({
      key: 'ask',
      tag: 'Ask us anything',
      title: `${upper(orList(quick.map((type) => lower(type.label))))}?`,
      detail: 'One tap, and it goes straight to the right team.',
      icon: 'bell',
      go: { anchor: 'ask' },
      action: 'Ask now',
    });

  return slides;
}

/** Every photo the slides can show at any hour, for the page's credits. */
export function glimpsePhotos(hotel: Hotel): { name: string; photo?: HotelPhoto }[] {
  const dish = (id: string | undefined) => {
    const photo = dishPhoto(hotel, id);
    const name = hotel.menu?.sections.flatMap((section) => section.dishes).find((one) => one.id === id)?.name ?? '';
    return { name, photo };
  };
  const place = placeToShow(hotel);
  return [
    ...hotel.dining.map((outlet) => dish(outlet.dish)),
    dish(hotel.breakfast?.dish),
    ...(place ? [{ name: place.name, photo: place.photo }] : []),
  ];
}
