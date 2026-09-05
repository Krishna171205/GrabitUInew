// GA4 ecommerce funnel events. Shared by MenuClient.tsx and cart/page.tsx so the
// dataLayer payload shape isn't duplicated at every add-to-cart call site.
// No currency field on any of these types - the app is India-only, INR assumed,
// matching the `purchase` event in order/[id]/page.tsx.

type EcommerceItem = {
  item_id: string;
  item_name: string;
  price: number;
  quantity?: number;
};

function pushEcommerce(event: string, value: number, items: EcommerceItem[]) {
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({
    event,
    ecommerce: { value, currency: 'INR', items },
  });
}

export function pushViewItem(items: { id: number; name: string; price: number }[]) {
  const value = items.reduce((sum, item) => sum + item.price, 0);
  pushEcommerce(
    'view_item',
    value,
    items.map(item => ({ item_id: String(item.id), item_name: item.name, price: item.price })),
  );
}

export function pushAddToCart(item: { menu_item_id: number; name: string; price: number; quantity: number }) {
  pushEcommerce('add_to_cart', item.price * item.quantity, [
    { item_id: String(item.menu_item_id), item_name: item.name, price: item.price, quantity: item.quantity },
  ]);
}

export function pushBeginCheckout(
  value: number,
  items: { menu_item_id: number; name: string; price: number; quantity: number }[],
) {
  pushEcommerce(
    'begin_checkout',
    value,
    items.map(item => ({ item_id: String(item.menu_item_id), item_name: item.name, price: item.price, quantity: item.quantity })),
  );
}

export function pushPlaceOrderClick(
  value: number,
  items: { menu_item_id: number; name: string; price: number; quantity: number }[],
) {
  pushEcommerce(
    'place_order_click',
    value,
    items.map(item => ({ item_id: String(item.menu_item_id), item_name: item.name, price: item.price, quantity: item.quantity })),
  );
}
