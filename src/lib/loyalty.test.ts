import { describe, expect, it } from 'vitest';
import { stampProgressLine, type StampStatus } from './loyalty';

const cookie = { stamps: 5, reward_label: 'Free cookie', reward_type: 'free_item' as const, value: 80 };
const base: StampStatus = { active: true, tiers: [cookie], card_size: 5, stamps: 3, lifetime_stamps: 3, stamped_today: false, next: cookie };

describe('stampProgressLine', () => {
  it('counts stamps to the next reward', () => {
    expect(stampProgressLine(base)).toBe('2 more stamps → free cookie');
    expect(stampProgressLine({ ...base, stamps: 4 })).toBe('1 more stamp → free cookie');
  });
  it('says reached on the tier stamp', () => {
    expect(stampProgressLine({ ...base, stamps: 5 })).toBe('5 stamps reached: free cookie');
  });
  it('is silent when the card is off or empty', () => {
    expect(stampProgressLine(null)).toBeNull();
    expect(stampProgressLine({ ...base, active: false })).toBeNull();
    expect(stampProgressLine({ ...base, next: null })).toBeNull();
  });
});
