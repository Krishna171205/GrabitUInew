import { describe, expect, it } from 'vitest';
import { containsLine, dietaryBadges, matchesTagFilter, matchesTagFilters } from './menuTags';

const pasta = { allergens: ['gluten', 'milk', 'tree_nuts'], dietary: ['jain'] };
const salad = { allergens: [], dietary: ['vegan', 'gluten_free'] };
const untagged = {};

describe('matchesTagFilter', () => {
  it('vegan and jain need the explicit tag', () => {
    expect(matchesTagFilter(salad, 'vegan')).toBe(true);
    expect(matchesTagFilter(pasta, 'vegan')).toBe(false);
    expect(matchesTagFilter(pasta, 'jain')).toBe(true);
    expect(matchesTagFilter(untagged, 'jain')).toBe(false);
  });
  it('exclusion filters drop items that declare the allergen', () => {
    expect(matchesTagFilter(pasta, 'no_nuts')).toBe(false);
    expect(matchesTagFilter(pasta, 'no_dairy')).toBe(false);
    expect(matchesTagFilter(pasta, 'no_gluten')).toBe(false);
    expect(matchesTagFilter({ allergens: ['peanuts'] }, 'no_nuts')).toBe(false);
    expect(matchesTagFilter(salad, 'no_dairy')).toBe(true);
  });
  it('a missing or null field counts as empty', () => {
    expect(matchesTagFilter(untagged, 'no_gluten')).toBe(true);
    expect(matchesTagFilter({ allergens: null, dietary: null }, 'no_nuts')).toBe(true);
  });
});

describe('matchesTagFilters', () => {
  it('requires every selected filter', () => {
    expect(matchesTagFilters(salad, ['vegan', 'no_dairy'])).toBe(true);
    expect(matchesTagFilters(pasta, ['jain', 'no_dairy'])).toBe(false);
    expect(matchesTagFilters(pasta, [])).toBe(true);
  });
});

describe('labels', () => {
  it('formats badges and the contains line, dropping unknown codes', () => {
    expect(dietaryBadges(salad)).toEqual(['Vegan', 'Gluten free']);
    expect(containsLine(pasta)).toBe('Gluten, Milk, Tree nuts');
    expect(containsLine({ allergens: ['future_code'] })).toBeNull();
    expect(containsLine(untagged)).toBeNull();
  });
});
