import { describe, expect, it } from 'vitest';
import type { Dish } from './ramyunKit';
import { allVeg, dishesOf, featureDishes, greetingFor, indiaHour, kindOf, resolvePicks, searchDishes, sectionCover } from './appMenuData';

let nextId = 1;
const dish = (name: string, group: string, extra: Partial<Dish> = {}): Dish =>
  ({
    id: nextId++,
    name,
    group,
    price: 100,
    description: null,
    is_bestseller: false,
    photo: { kind: 'own', src: `/p/${nextId}.jpg` },
    meta: { kind: 'dessert', spice: 0, note: '', art: { glyph: 'cup', tint: '#000' } },
    ...extra,
  }) as unknown as Dish;
const noPhoto = { photo: null } as Partial<Dish>;

const frappe = dish('Crunchy Hazelnut Frappe', 'Peak Brew Frappe');
const cheesecake = dish('Oreo Cheesecake', 'Shakes');
const kitkat = dish('KitKat X Oreo Shake', 'Shakes', noPhoto);
const belgian = dish('Belgian Chocolate', 'Shakes', { is_bestseller: true });
const mojito = dish('Passionfruit Mojito', 'Mocktails', { is_bestseller: true });
const momos = dish('Creamy Momos', 'Himalayan Dumplings', { description: 'Afghani style, 6 pcs' });
const steam = dish('Steam Momos', 'Himalayan Dumplings');
const jhol = dish('Jhol Momos', 'Himalayan Dumplings', { description: 'Darjeeling style, 6 pcs', is_bestseller: true });
const boba = dish('Taro Boba', 'Boba Specialities', noPhoto);
const menu = [frappe, cheesecake, kitkat, belgian, mojito, momos, steam, jhol, boba];
const groups = ['Peak Brew Frappe', 'Shakes', 'Mocktails', 'Himalayan Dumplings', 'Boba Specialities'];

describe('kindOf', () => {
  it('readsTheCafesFlagsWithEggBeforeVegAndNothingWhereItHasntSaid', () => {
    expect(kindOf(dish('Steam Momos', 'Momos', { is_veg: true }))).toBe('veg');
    expect(kindOf(dish('Chicken Momos', 'Momos', { is_veg: false }))).toBe('non');
    expect(kindOf(dish('Brownie', 'Dessert', { is_veg: true, allergens: ['eggs'] } as Partial<Dish>))).toBe('egg');
    expect(kindOf(dish('Waffle', 'Dessert', { dietary: ['contains_egg'] } as Partial<Dish>))).toBe('egg');
    expect(kindOf(dish('Soup', 'Soups'))).toBeNull();
  });
});

describe('allVeg', () => {
  const veg = dish('Steam Momos', 'Momos', { is_veg: true });
  it('isTrueOnlyWhenEveryDishIsFlaggedVeg', () => {
    expect(allVeg([veg, dish('Falafel Wrap', 'Wraps', { is_veg: true })])).toBe(true);
    expect(allVeg([veg, dish('Chicken Wrap', 'Wraps', { is_veg: false })])).toBe(false);
    expect(allVeg([veg, dish('Brownie', 'Dessert', { is_veg: true, allergens: ['eggs'] } as Partial<Dish>)])).toBe(false);
  });
  it('claimsNothingForADishTheCafeHasntFlaggedOrAnEmptyMenu', () => {
    expect(allVeg([veg, dish('Soup', 'Soups')])).toBe(false);
    expect(allVeg([])).toBe(false);
  });
});

describe('resolvePicks', () => {
  it('takesTheCafesOwnPicksInItsOrderSkippingThoseWithoutAPhotoOrNotOnTheMenu', () => {
    const picks = resolvePicks(menu, ['oreo cheesecake', 'KitKat X Oreo Shake', 'Blueberry Cheesecake', ' Crunchy Hazelnut Frappe ', 'Belgian Chocolate'], groups);
    expect(picks.map((d) => d.name)).toEqual(['Oreo Cheesecake', 'Crunchy Hazelnut Frappe', 'Belgian Chocolate']);
  });

  it('listsAPickNamedTwiceOnce', () => {
    const picks = resolvePicks(menu, ['Oreo Cheesecake', 'Oreo Cheesecake', 'Belgian Chocolate', 'Passionfruit Mojito'], groups);
    expect(picks.map((d) => d.name)).toEqual(['Oreo Cheesecake', 'Belgian Chocolate', 'Passionfruit Mojito']);
  });

  it('fallsBackToBestSellersWithPhotosWhenFewerThanThreePicksResolve', () => {
    const picks = resolvePicks(menu, ['Oreo Cheesecake', 'Not On This Menu'], groups);
    expect(picks.map((d) => d.name)).toEqual(['Belgian Chocolate', 'Passionfruit Mojito', 'Jhol Momos']);
  });

  it('fallsBackToAPhotographedDishPerSectionWithNeitherPicksNorBestSellers', () => {
    const plain = menu.map((d) => ({ ...d, is_bestseller: false }));
    const picks = resolvePicks(plain, undefined, groups);
    // Boba Specialities has no photo, so it has no tile.
    expect(picks.map((d) => d.name)).toEqual(['Crunchy Hazelnut Frappe', 'Oreo Cheesecake', 'Passionfruit Mojito', 'Creamy Momos']);
  });

  it('stopsAtTheMaximum', () => {
    const many = Array.from({ length: 12 }, (_, i) => dish(`Pick ${i}`, 'Shakes'));
    expect(resolvePicks(many, many.map((d) => d.name), ['Shakes'], 8)).toHaveLength(8);
  });
});

describe('sectionCover', () => {
  it('isTheSectionsFirstDishWithAPhotoElseItsFirstDish', () => {
    expect(sectionCover([kitkat, cheesecake, belgian], 'Shakes')).toBe(cheesecake);
    expect(sectionCover(menu, 'Boba Specialities')).toBe(boba);
    expect(sectionCover(menu, 'Nowhere')).toBeUndefined();
  });
});

describe('featureDishes', () => {
  it('takesPhotographedDishesThoseDescribedFirst', () => {
    expect(featureDishes(menu, 'Himalayan Dumplings').map((d) => d.name)).toEqual(['Creamy Momos', 'Jhol Momos']);
    expect(featureDishes(menu, 'Himalayan Dumplings', 3).map((d) => d.name)).toEqual(['Creamy Momos', 'Jhol Momos', 'Steam Momos']);
  });

  it('leavesOutDishesWithoutAPhoto', () => {
    expect(featureDishes(menu, 'Boba Specialities')).toEqual([]);
  });
});

describe('searchDishes', () => {
  it('findsNothingForAnEmptyQuery', () => {
    expect(searchDishes(menu, '   ')).toEqual([]);
  });

  it('putsNamesThatStartWithTheQueryFirstThenNamesWithItThenTheRest', () => {
    const found = searchDishes(menu, 'momos');
    // All three names hold "momos"; none starts with it, so the menu's order stands.
    expect(found.map((d) => d.name)).toEqual(['Creamy Momos', 'Steam Momos', 'Jhol Momos']);
    expect(searchDishes(menu, 'oreo').map((d) => d.name)).toEqual(['Oreo Cheesecake', 'KitKat X Oreo Shake']);
  });

  it('matchesEveryWordAcrossTheNameSectionAndDescription', () => {
    expect(searchDishes(menu, 'darjeeling momos').map((d) => d.name)).toEqual(['Jhol Momos']);
    expect(searchDishes(menu, 'SHAKES chocolate').map((d) => d.name)).toEqual(['Belgian Chocolate']);
    expect(searchDishes(menu, 'momos pizza')).toEqual([]);
  });

  it('findsAWordTypedAsAPlural', () => {
    expect(searchDishes(menu, 'frappes').map((d) => d.name)).toEqual(['Crunchy Hazelnut Frappe']);
    expect(searchDishes(menu, 'Cheesecakes').map((d) => d.name)).toEqual(['Oreo Cheesecake']);
    expect(searchDishes(menu, 'mojitos').map((d) => d.name)).toEqual(['Passionfruit Mojito']);
  });
});

describe('dishesOf', () => {
  it('listsTheSectionsInTheOrderGivenAndEachInTheMenusOrder', () => {
    expect(dishesOf(menu, ['Mocktails', 'Peak Brew Frappe', 'Nowhere']).map((d) => d.name)).toEqual(['Passionfruit Mojito', 'Crunchy Hazelnut Frappe']);
  });
});

describe('greetingFor', () => {
  it('changesAtFiveNoonFiveAndTen', () => {
    expect([4, 5, 11, 12, 16, 17, 21, 22, 0].map(greetingFor)).toEqual([
      'Up late',
      'Good morning',
      'Good morning',
      'Good afternoon',
      'Good afternoon',
      'Good evening',
      'Good evening',
      'Up late',
      'Up late',
    ]);
  });
});

describe('indiaHour', () => {
  it('readsTheHourInIndiaWhateverTheDevicesZone', () => {
    expect(indiaHour(new Date('2026-12-31T00:00:00Z'))).toBe(5); // 05:30 IST
    expect(indiaHour(new Date('2026-12-31T12:29:00Z'))).toBe(17); // 17:59 IST
    expect(indiaHour(new Date('2026-12-31T18:45:00Z'))).toBe(0); // 00:15 IST, not 24
  });
});
