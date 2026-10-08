/** Cache tag on a cafe's menu fetch; the revalidate route drops it when the menu changes. */
export const menuCacheTag = (slug: string) => `menu-${slug}`;
