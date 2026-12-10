/** Cafes whose guests explore the menu and use the table features (Wi-Fi, games, reviews) but do not order here.
 *  ponytail: a slug list, not a per-cafe setting; move it to the cafe record when a second cafe needs it. */
const BROWSE_ONLY = new Set(['the-ramyun-house']);

export const isBrowseOnly = (slug: string) => BROWSE_ONLY.has(slug);
