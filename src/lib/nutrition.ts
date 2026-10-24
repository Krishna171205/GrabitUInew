/**
 * Menu descriptions carry nutrition inline ("Whole grains. ~41g protein, ~600 kcal"). On a card the
 * description is clamped to one line, which cut that tail off, so pull it out and show it on its own line.
 */
const NUTRITION = /~?\s*\d+(?:\.\d+)?\s*(?:g\s*protein|kcal)/gi;

export function splitNutrition(description: string): { text: string; nutrition: string } {
  const parts = description.match(NUTRITION) ?? [];
  if (parts.length === 0) return { text: description, nutrition: '' };
  const text = description.replace(NUTRITION, '').replace(/[\s,|.]+$/, '').replace(/\s{2,}/g, ' ').trim();
  const nutrition = parts.map((p) => p.replace(/^~?\s*/, '~').replace(/\s+/g, ' ')).join(' · ');
  return { text, nutrition };
}
