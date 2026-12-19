import { describe, expect, it } from 'vitest';
import { STAYS, stayBySlug } from './stays';

describe('stay guides', () => {
  it('gives every stay its own URL-safe slug', () => {
    const slugs = STAYS.map((s) => s.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const slug of slugs) expect(slug).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
  });

  it('finds a stay by its slug, and nothing for an unknown one', () => {
    for (const stay of STAYS) expect(stayBySlug(stay.slug)).toBe(stay);
    expect(stayBySlug('no-such-stay')).toBeUndefined();
  });

  it('has house rules in every group', () => {
    for (const stay of STAYS) {
      expect(stay.rules.length).toBeGreaterThan(0);
      for (const group of stay.rules) expect(group.items.length).toBeGreaterThan(0);
    }
  });

  it('links every nearby place to a map over https', () => {
    for (const stay of STAYS)
      for (const group of stay.nearby ?? [])
        for (const place of group.places) expect(place.maps).toMatch(/^https:\/\//);
  });
});
