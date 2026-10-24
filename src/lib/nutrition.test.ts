import { describe, expect, it } from 'vitest';
import { splitNutrition } from './nutrition';

describe('splitNutrition', () => {
  it('pulls protein and kcal out of the description', () => {
    expect(splitNutrition('Whole grains, high fibre. Served hot. ~41g protein, ~600 kcal'))
      .toEqual({ text: 'Whole grains, high fibre. Served hot', nutrition: '~41g protein · ~600 kcal' });
  });
  it('handles protein only', () => {
    expect(splitNutrition('Chicken breast, kebab, salami. ~72g protein'))
      .toEqual({ text: 'Chicken breast, kebab, salami', nutrition: '~72g protein' });
  });
  it('leaves a plain description alone', () => {
    expect(splitNutrition('Cold espresso')).toEqual({ text: 'Cold espresso', nutrition: '' });
  });
});
