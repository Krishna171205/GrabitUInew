import { describe, expect, it } from 'vitest';
import { landingCafe, newYearOn } from './cafeLanding';

describe('newYearOn', () => {
  it('wishes the year of its last day, up to the end of that day in India', () => {
    expect(newYearOn('2027-01-15', Date.parse('2027-01-01T20:00:00+05:30'))).toBe(2027);
    expect(newYearOn('2027-01-15', Date.parse('2027-01-15T23:59:00+05:30'))).toBe(2027);
  });
  it('is over by itself the day after, and never on without a last day', () => {
    expect(newYearOn('2027-01-15', Date.parse('2027-01-16T00:00:00+05:30'))).toBeNull();
    expect(newYearOn(undefined, Date.parse('2027-01-01T20:00:00+05:30'))).toBeNull();
  });
});

describe('The Hims Cafe, Knowledge Park', () => {
  it('is hosted by its own yak, and its New Year touch has an end', () => {
    const cafe = landingCafe('the-hims-cafe-knowledge-park');
    expect(cafe?.mascot).toBe('yak');
    expect(newYearOn(cafe?.newYear, Date.parse('2027-02-01T00:00:00+05:30'))).toBeNull();
  });
});
