import { describe, expect, it } from 'vitest';
import {
  formatHours,
  formatMinute,
  formatTime,
  formatWindow,
  hotelClock,
  inWindow,
  isOpen,
  minutesToOpen,
  openLabel,
  toMinutes,
} from './hours';

describe('hotel hours', () => {
  it('reads 24-hour times and refuses anything else', () => {
    expect(toMinutes('00:00')).toBe(0);
    expect(toMinutes('07:30')).toBe(450);
    expect(toMinutes('23:59')).toBe(1439);
    for (const bad of ['24:00', '7:60', '7', '07:3', 'ab:cd', '']) expect(() => toMinutes(bad)).toThrow();
  });

  it('tells the time on the hotel’s clock, whatever the phone’s', () => {
    // 18:30 UTC on 26 December is midnight in Delhi, on the 27th.
    const at = Date.UTC(2026, 11, 26, 18, 30);
    expect(hotelClock(at, 'Asia/Kolkata')).toEqual({ minutes: 0, day: '2026-12-27' });
    expect(hotelClock(at, 'UTC')).toEqual({ minutes: 18 * 60 + 30, day: '2026-12-26' });
  });

  it('opens a window at its start and closes it at its end', () => {
    const lunch = { from: '12:30', to: '15:00' };
    expect(inWindow(lunch, toMinutes('12:29'))).toBe(false);
    expect(inWindow(lunch, toMinutes('12:30'))).toBe(true);
    expect(inWindow(lunch, toMinutes('14:59'))).toBe(true);
    expect(inWindow(lunch, toMinutes('15:00'))).toBe(false);
  });

  it('runs a window past midnight when it ends before it starts', () => {
    const bar = { from: '17:00', to: '00:30' };
    expect(inWindow(bar, toMinutes('16:59'))).toBe(false);
    expect(inWindow(bar, toMinutes('23:00'))).toBe(true);
    expect(inWindow(bar, toMinutes('00:15'))).toBe(true);
    expect(inWindow(bar, toMinutes('00:30'))).toBe(false);
  });

  it('counts a window from a time to the same time as all day, and always as open', () => {
    expect(inWindow({ from: '06:00', to: '06:00' }, 0)).toBe(true);
    expect(isOpen('always', 1234)).toBe(true);
    expect(isOpen([{ from: '06:00', to: '10:00' }], toMinutes('11:00'))).toBe(false);
  });

  it('counts the minutes to the next opening, past midnight too', () => {
    const meals = [
      { from: '12:30', to: '15:00' },
      { from: '19:00', to: '23:00' },
    ];
    expect(minutesToOpen(meals, toMinutes('13:00'))).toBe(0);
    expect(minutesToOpen(meals, toMinutes('16:00'))).toBe(180);
    expect(minutesToOpen(meals, toMinutes('23:30'))).toBe(13 * 60);
    expect(minutesToOpen('always', 0)).toBe(0);
  });

  it('writes times the way guests read them', () => {
    expect(formatTime('07:00')).toBe('7 AM');
    expect(formatTime('10:30')).toBe('10:30 AM');
    expect(formatTime('12:00')).toBe('12 PM');
    expect(formatTime('00:30')).toBe('12:30 AM');
    expect(formatTime('19:05', false)).toBe('7:05');
    expect(formatMinute(1230)).toBe('8:30 PM');
    expect(formatMinute(-30)).toBe('11:30 PM');
  });

  it('says AM or PM once within one half of the day, and at both ends across noon or midnight', () => {
    expect(formatWindow({ from: '07:00', to: '10:30' })).toBe('7–10:30 AM');
    expect(formatWindow({ from: '12:30', to: '15:00' })).toBe('12:30–3 PM');
    expect(formatWindow({ from: '09:00', to: '12:00' })).toBe('9 AM–12 PM');
    expect(formatWindow({ from: '17:00', to: '00:30' })).toBe('5 PM–12:30 AM');
    expect(formatHours('always')).toBe('24 hours');
    expect(
      formatHours([
        { from: '12:30', to: '15:00' },
        { from: '19:00', to: '23:00' },
      ]),
    ).toBe('12:30–3 PM, 7–11 PM');
  });

  it('says what the hours mean right now', () => {
    const gym = [{ from: '06:00', to: '22:00' }];
    expect(openLabel(gym, toMinutes('09:00'))).toEqual({ open: true, label: 'Open till 10 PM' });
    expect(openLabel(gym, toMinutes('23:00'))).toEqual({ open: false, label: 'Opens at 6 AM' });
    expect(openLabel('always', 0)).toEqual({ open: true, label: 'Open 24 hours' });
  });
});
