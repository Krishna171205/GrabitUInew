# Cafe-wide reviews + data-driven "Highly reordered" tag

Status: approved, ready for implementation plan.
Repos touched: `grabitui` (frontend), `preorderservice` (backend).
Branch (both repos): `feat/cafe-wide-reviews-and-reorder-tag`.

## Problem

Ratings currently render per menu item (`RatingBadge` in `CustomizeSheet.tsx`, the
★avg(count) on grid cards in `MenuClient.tsx`), sourced from
`ReviewService.ratingSummaryForCafe` / `forMenuItem` in preorderservice. Those only
use reviews from **single-item orders** (`OrderReviewRepository.findSingleItemReviewRowsForCafe`),
the one case a whole-order review can be attributed to one dish without guessing. Since
most orders carry 2+ items, most items show nothing, and the few that do show n=1–2
samples — noisy, and a cafe can influence it by nudging single-item orders.

Reviews are collected per-order already (`ReviewSheet.tsx` → `POST /orders/{orderId}/review`
→ `OrderReview` row carries `cafeId`), so the right level for display is the cafe, not
the product — matching how Zomato/Swiggy show a restaurant-level rating + review list,
never a per-dish star.

Separately, the current "BESTSELLER" tag (`item.is_bestseller`) is a manual flag synced
from the cafe's Omega POS (`InternalCafeService.setBestseller`) — cafe-controlled, not
data-driven. "Highly reordered" must be computed only from our own order data, with no
cafe input.

## Design

### 1. Cafe-wide rating + reviews

**Backend (`preorderservice`)**
- `ReviewService.forCafePublic(cafeId)` — new method, sibling of the existing
  `forMenuItem` (first-name-only, moderation-filtered — a review whose comment fails
  moderation is dropped from the list entirely, same rule already used there). Reuses
  the existing `OrderReviewRepository.findByCafeIdAndCreatedAtAfterOrderByCreatedAtDesc(cafeId, EPOCH)`
  — no new repository query needed for the list itself.
- `ReviewService.ratingSummaryPublic(cafeId)` — new method returning `{avgRating, reviewCount}`
  computed over **all** of the cafe's reviews, unfiltered by comment moderation (a 5-star
  rating is real regardless of whether its comment gets hidden — deliberately not
  reusing `ratingSummaryForCafe`'s pattern of excluding a whole review from the average
  because its comment failed moderation).
- New DTO `CafeReviewDto(Integer rating, List<String> tags, String comment, String reviewer_first_name, String items, OffsetDateTime created_at)`
  (adds `items`, the "Cold Coffee, Fries" ordered-items line, vs. `MenuItemReviewDto`
  which doesn't need it since it's already scoped to one item).
- New endpoint in `CafeController`: `GET /api/grabit/cafes/{slug}/reviews` →
  `{avgRating: number, reviewCount: int, reviews: CafeReviewDto[]}`. Matches the
  existing `{slug}`-based public-cafe-route convention (`/cafes/{slug}/status`). Add to
  `SecurityConfig`'s permitAll list alongside the other public `/cafes/*` routes.
- `MenuCafeSummary` gains `avgRating` (`BigDecimal`, null when no reviews) and
  `reviewCount` (`Integer`, 0 when none) — computed in `MenuService.getPublicMenu` via
  `ratingSummaryPublic`, so the cafe header can render the star without a second round
  trip on page load; the tap-through review list still hits the new endpoint lazily.
- Remove: `ratingSummaryForCafe`, `forMenuItem`, `ItemRatingSummary`,
  `MenuController`'s `GET /menu/item/{itemId}/reviews`, `MenuItemDto.reviewAvg` /
  `reviewCount`. `findSingleItemReviewRowsForCafe` / `findSingleItemReviewsForMenuItem`
  in `OrderReviewRepository` become unused — delete them too (nothing else calls them).

**Frontend (`grabitui`)**
- `MenuClient.tsx` cafe header: render `cafe.avgRating`/`cafe.reviewCount` as ★4.2 (128),
  tappable. Tap opens a new bottom sheet (same visual language as `ReviewSheet.tsx` —
  drag handle, spring transition) listing reviews: reviewer first name, stars, tags,
  items ordered, comment, relative date. Fetches
  `/api/proxy/grabit/cafes/${slug}/reviews` on open (not on page load).
- `MenuClient.tsx` grid card (~line 740): remove the `item.review_count`/`review_avg`
  star block entirely.
- `CustomizeSheet.tsx`: remove `RatingBadge`, `ReviewsSection`, the `ItemReview`
  interface, and the `reviews` fetch/prop feeding them.
- `MenuItemWithRating` type: drop `review_avg`/`review_count`, gains `highly_reordered`
  (see below).

### 2. "Highly reordered" tag

**Definition** (locked): a menu item is `highly_reordered` when, among **completed**
orders at that cafe, at least 5 distinct customers have ordered it, and at least 30% of
those customers ordered it 2+ times.

**Backend query** — new native query in `OrderRepository` (or a new
`MenuItemStatsRepository`, matching the existing `findTopItemsRaw` pattern), Postgres CTE:

```sql
WITH customer_item_orders AS (
  SELECT oi.menu_item_id, o.customer_id, COUNT(DISTINCT o.id) AS order_count
  FROM grabit_order_items oi
  JOIN grabit_orders o ON o.id = oi.order_id
  WHERE o.cafe_id = :cafeId AND o.status = 'completed'
  GROUP BY oi.menu_item_id, o.customer_id
)
SELECT menu_item_id,
       COUNT(*) AS distinct_customers,
       COUNT(*) FILTER (WHERE order_count >= 2) AS repeat_customers
FROM customer_item_orders
GROUP BY menu_item_id
```

Service computes the boolean from the two counts (`distinct_customers >= 5 &&
repeat_customers * 1.0 / distinct_customers >= 0.30`) — the 5/30% constants live as
named constants in the service, not inline, so a future threshold tweak is a one-line
change. `MenuService.getPublicMenu` calls this alongside the existing item query and
embeds `highly_reordered` into `MenuItemDto` (replacing the removed `reviewAvg`/`reviewCount`
fields).

Computed live per menu fetch (same as `is_bestseller`/`ratingSummaryForCafe` today) and
embedded in the already-`@Cacheable` `MenuResponse` — refreshes whenever the menu cache
is evicted (item add/edit/etc.), same staleness characteristics as every other field in
that response today. No new caching mechanism.

**Frontend**: grid card's badge slot (~line 723) shows "Highly reordered" (green/data
tone, distinct from the amber "BESTSELLER" flame badge) when `item.highly_reordered` is
true. If both `is_bestseller` and `highly_reordered` are true for the same item, show
both — cafe's own claim and our own signal aren't mutually exclusive, and hiding one
would look like the two disagree. (Icon language for "Highly reordered" — proposed:
`MS name="autorenew"` or `"replay"`, a distinct green — to be finalized during
implementation, not a spec-blocking decision.)

## Data flow

Order placed → `grabit_orders`/`grabit_order_items` rows written (unchanged) → next
`/menu/{slug}` fetch (cache miss) → `MenuService.getPublicMenu` runs the existing item
query + `ratingSummaryPublic` (cafe-level) + the new reorder-stats query → embeds
`avgRating`/`reviewCount` on `MenuCafeSummary` and `highly_reordered` on each
`MenuItemDto` → cached as one `MenuResponse` → `MenuClient.tsx` renders cafe-level
★ in the header and the reorder tag on cards, no per-item star anywhere. Reviews list
sheet is a separate on-demand fetch (`/cafes/{slug}/reviews`), not part of the cached
menu payload, so it's always current.

## Error handling

- Cafe with zero reviews: `avgRating` null, `reviewCount` 0 — header hides the ★ block
  entirely rather than showing "0.0 (0)" (matches today's `item.review_count != null &&
  review_count > 0` guard pattern).
- Item with zero orders or below the sample floor: `highly_reordered` false — no tag,
  same as today's "no entry = nothing shown" behavior in `ratingSummaryForCafe`.
- Reviews-list fetch failure: sheet shows an inline retry state; never blocks the menu
  page (same defensive pattern already used in `ReviewGate`'s `try/catch`).

## Testing

- Backend (JUnit, matching existing `ReviewServiceTest`/`OrderServiceTest` style if
  present, else new test classes):
  - `forCafePublic`: only first name (no last name/phone) leaks; a review with an
    unclean comment is excluded from the list.
  - `ratingSummaryPublic`: average includes reviews whose comments were moderated out;
    zero-review cafe returns null/0, not a divide-by-zero.
  - Reorder-flag query: item at exactly 5 customers / exactly 30% repeat rate (boundary
    inclusive per the `>=` in the definition); item with 4 customers even at 100% repeat
    rate stays un-flagged (sample floor); cancelled/pending orders don't count toward
    either the customer or repeat counts.
- Frontend: no existing test harness covers these components (confirmed by grep) —
  manual verification in dev preview: cafe header renders the sheet with seeded review
  data, reorder tag appears only on items crossing the threshold with seeded order data,
  removed per-item stars don't regress the grid layout.

## Out of scope

- Changing `ReviewSheet.tsx`'s submission flow (already correctly cafe/order-scoped).
- Cafe-owner dashboard (`omegawebui`) — already has its own `forCafe`/`InternalReviewController`
  path, untouched by this work.
- Pagination on the reviews-list sheet (ship with a single unpaginated fetch; add if a
  cafe's review count makes that impractical).
