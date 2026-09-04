# Cafe-wide Reviews + Highly-Reordered Tag Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Move Grabit's customer-facing rating display from per-menu-item (noisy, cafe-influenceable) to per-cafe (matches how reviews are actually collected), and add a "Highly reordered" item tag computed purely from order-frequency data.

**Architecture:** Backend (`preorderservice`) adds a public cafe-reviews endpoint and a reorder-frequency query, embeds cafe-level rating + per-item reorder flag into the existing (cached) menu response, and deletes the single-item-order rating machinery it replaces. Frontend (`grabitui`) swaps the per-item star badge for a cafe-header rating that opens a review-list sheet, and a data-driven tag on item cards.

**Tech Stack:** Java 21 / Spring Boot 3 / Spring Data JPA (native Postgres queries) / JUnit 5 + Testcontainers (`preorderservice`); Next.js / React / TypeScript, inline style objects, Framer Motion (`grabitui`).

**Spec:** [`docs/superpowers/specs/2026-09-04-cafe-reviews-highly-reordered-design.md`](../specs/2026-09-04-cafe-reviews-highly-reordered-design.md)

## Global Constraints

- Both repos work on branch `feat/cafe-wide-reviews-and-reorder-tag` (already created in each — do not create a new branch).
- Backend JSON is globally snake_cased (`application.yml`: `spring.jackson.property-naming-strategy: SNAKE_CASE`). Java record/DTO fields stay camelCase and rely on this — **except** the `review` package's public DTOs (`OrderReviewDto`, `MenuItemReviewDto`, and the new `CafeReviewDto`), which spell fields in snake_case directly in the Java source (existing convention in that package) — match whichever convention the file you're editing already uses.
- Boolean DTO fields that must render as `is_xxx` need an explicit `@JsonProperty` (see `MenuItemDto.isBestseller`); a plain (non-`is`-prefixed) boolean like the new `highlyReordered` does not.
- "Real order" filter for aggregate queries is `status NOT IN ('cancelled', 'pending')` — the existing convention (`OrderRepository.findTopItemsRaw`, `findBookedCountsForDate`), not `= 'completed'`.
- "Highly reordered" thresholds: **≥5 distinct customers** and **≥30% of them ordered 2+ times** — both as named constants, not inline literals.
- Frontend has no test framework (`grabitui/package.json` has no jest/vitest/testing-library) — frontend tasks are verified manually in the dev preview, not with automated tests. Do not add a test framework as part of this plan.
- Match existing UI style exactly: `MS` icon component, the `S`/`C` inline-style objects already in each file, `var(--gb-*)` CSS custom properties. Do not introduce a new design system or restyle unrelated elements.
- New menu-item/cafe fields that only one screen needs stay as local TypeScript intersection types in the consuming file (the established pattern for `review_avg`/`review_count`) rather than being added to the shared `@gradient365/gradient-commons` (`file:../types`) package.

---

## Task 1: `ReviewService.forCafePublic` — public cafe review list

**Repo:** `preorderservice`

**Files:**
- Create: `src/main/java/com/gradient365/grabit/review/dto/CafeReviewDto.java`
- Modify: `src/main/java/com/gradient365/grabit/review/ReviewService.java`
- Create: `src/test/java/com/gradient365/grabit/review/ReviewServiceTest.java`

**Interfaces:**
- Produces: `CafeReviewDto(Integer rating, List<String> tags, String comment, String reviewer_first_name, String items, OffsetDateTime created_at)`; `ReviewService.forCafePublic(int cafeId): List<CafeReviewDto>`.
- Consumes: existing `OrderReviewRepository.findByCafeIdAndCreatedAtAfterOrderByCreatedAtDesc`, `ReviewService.sinceFor(String)`, `ReviewModerationService.isClean(String)`, `OrderItemRepository.findByOrderIdIn`, `CustomerRepository.findAllById` — all already present in `ReviewService`.

- [ ] **Step 1: Create `CafeReviewDto`**

```java
package com.gradient365.grabit.review.dto;

import java.time.OffsetDateTime;
import java.util.List;

/**
 * A cafe's review shown publicly on its own page - visible to every customer browsing
 * the cafe, not just the business (unlike {@link OrderReviewDto}, the owner-facing view).
 */
public record CafeReviewDto(
        Integer rating, List<String> tags, String comment, String reviewer_first_name,
        String items, OffsetDateTime created_at) {}
```

- [ ] **Step 2: Write the failing test**

```java
package com.gradient365.grabit.review;

import com.gradient365.grabit.AbstractIntegrationTest;
import com.gradient365.grabit.cafe.Cafe;
import com.gradient365.grabit.cafe.CafeRepository;
import com.gradient365.grabit.customer.Customer;
import com.gradient365.grabit.customer.CustomerRepository;
import com.gradient365.grabit.order.Order;
import com.gradient365.grabit.order.OrderItem;
import com.gradient365.grabit.order.OrderItemRepository;
import com.gradient365.grabit.order.OrderRepository;
import com.gradient365.grabit.order.OrderStatus;
import com.gradient365.grabit.order.PaymentMethod;
import com.gradient365.grabit.order.PaymentStatus;
import com.gradient365.grabit.review.dto.CafeReviewDto;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import java.math.BigDecimal;
import java.time.LocalTime;
import java.time.OffsetDateTime;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

class ReviewServiceTest extends AbstractIntegrationTest {

    @Autowired ReviewService reviewService;
    @Autowired OrderReviewRepository reviewRepo;
    @Autowired OrderRepository orders;
    @Autowired OrderItemRepository orderItems;
    @Autowired CafeRepository cafes;
    @Autowired CustomerRepository customers;

    private static String nineDigits() {
        return String.format("%09d", System.nanoTime() % 1_000_000_000L);
    }

    private int cafe() {
        Cafe c = new Cafe();
        String unique = UUID.randomUUID().toString();
        c.setSlug("test-cafe-" + unique);
        c.setName("Test Cafe");
        c.setPhone("9" + nineDigits());
        c.setAddress("1 Test Lane");
        c.setCity("Delhi");
        c.setOpeningTime(LocalTime.of(8, 0));
        c.setClosingTime(LocalTime.of(22, 0));
        c.setActive(true);
        c.setCashfreeMerchantId("grabit_cafe_" + unique);
        c.setCashfreeMerchantStatus("MIN_KYC_APPROVED");
        c.setCreatedAt(OffsetDateTime.now());
        return cafes.save(c).getId();
    }

    private int customer(String name) {
        Customer cu = new Customer();
        cu.setPhone("8" + nineDigits());
        cu.setName(name);
        cu.setCreatedAt(OffsetDateTime.now());
        return customers.save(cu).getId();
    }

    private int order(int cafeId, int customerId) {
        Order o = new Order();
        o.setCafeId(cafeId);
        o.setCustomerId(customerId);
        o.setStatus(OrderStatus.completed);
        o.setPaymentMethod(PaymentMethod.counter);
        o.setPaymentStatus(PaymentStatus.paid);
        o.setTotalAmount(new BigDecimal("100.00"));
        o.setCreatedAt(OffsetDateTime.now());
        o.setUpdatedAt(OffsetDateTime.now());
        int id = orders.save(o).getId();
        OrderItem oi = new OrderItem();
        oi.setOrderId(id);
        oi.setMenuItemId(1);
        oi.setMenuItemName("Cold Coffee");
        oi.setQuantity(1);
        oi.setUnitPrice(new BigDecimal("100.00"));
        orderItems.save(oi);
        return id;
    }

    private void review(int orderId, int customerId, int cafeId, int rating, String comment) {
        OrderReview r = new OrderReview();
        r.setOrderId(orderId);
        r.setCustomerId(customerId);
        r.setCafeId(cafeId);
        r.setRating(rating);
        r.setComment(comment);
        r.setUpdatedAt(OffsetDateTime.now());
        reviewRepo.save(r);
    }

    @Test
    void forCafePublic_showsFirstNameOnlyAndOrderedItems() {
        int cafeId = cafe();
        int customerId = customer("Jane Doe");
        int orderId = order(cafeId, customerId);
        review(orderId, customerId, cafeId, 5, "Loved it");

        var reviews = reviewService.forCafePublic(cafeId);

        assertThat(reviews).hasSize(1);
        CafeReviewDto r = reviews.get(0);
        assertThat(r.reviewer_first_name()).isEqualTo("Jane");
        assertThat(r.items()).isEqualTo("Cold Coffee");
        assertThat(r.rating()).isEqualTo(5);
    }

    @Test
    void forCafePublic_excludesReviewWithUncleanComment() {
        int cafeId = cafe();
        int customerId = customer("Jane Doe");
        int orderId = order(cafeId, customerId);
        review(orderId, customerId, cafeId, 1, "This place is shit");

        assertThat(reviewService.forCafePublic(cafeId)).isEmpty();
    }
}
```

- [ ] **Step 3: Run test to verify it fails**

Run: `./mvnw -q -Dtest=ReviewServiceTest test`
Expected: FAIL — `forCafePublic` does not exist on `ReviewService`.

- [ ] **Step 4: Implement `forCafePublic`**

In `ReviewService.java`, add the import `import com.gradient365.grabit.review.dto.CafeReviewDto;` and add this method (place it after `forCafe`, before `forMenuItem`):

```java
    /**
     * Public reviews for a cafe's own page - every customer browsing sees this, not
     * just the owner ({@link #forCafe}). First name only and moderation-filtered, same
     * privacy/cleanliness rules as {@link #forMenuItem}, but scoped to the whole cafe -
     * a review is collected at the order/cafe level, never per item.
     */
    @Transactional(readOnly = true)
    public List<CafeReviewDto> forCafePublic(int cafeId) {
        List<OrderReview> reviews = reviewRepo.findByCafeIdAndCreatedAtAfterOrderByCreatedAtDesc(cafeId, sinceFor("all")).stream()
                .filter(r -> moderationService.isClean(r.getComment()))
                .toList();
        List<Integer> orderIds = reviews.stream().map(OrderReview::getOrderId).toList();
        Map<Integer, String> itemsByOrder = orderIds.isEmpty() ? Map.of()
                : orderItemRepo.findByOrderIdIn(orderIds).stream()
                        .collect(Collectors.groupingBy(OrderItem::getOrderId,
                                Collectors.mapping(OrderItem::getMenuItemName, Collectors.joining(", "))));

        List<Integer> customerIds = reviews.stream().map(OrderReview::getCustomerId).distinct().toList();
        Map<Integer, Customer> customersById = customerIds.isEmpty() ? Map.of()
                : customerRepo.findAllById(customerIds).stream()
                        .collect(Collectors.toMap(Customer::getId, c -> c));

        return reviews.stream()
                .map(r -> {
                    Customer c = customersById.get(r.getCustomerId());
                    String firstName = c == null || c.getName() == null ? "A Grabit customer"
                            : c.getName().trim().split("\\s+")[0];
                    return new CafeReviewDto(
                            r.getRating(),
                            r.getTags() == null || r.getTags().isBlank() ? List.of() : Arrays.asList(r.getTags().split(",")),
                            r.getComment(), firstName, itemsByOrder.getOrDefault(r.getOrderId(), ""),
                            r.getCreatedAt());
                })
                .toList();
    }
```

- [ ] **Step 5: Run test to verify it passes**

Run: `./mvnw -q -Dtest=ReviewServiceTest test`
Expected: PASS (2 tests)

- [ ] **Step 6: Commit**

```bash
git add src/main/java/com/gradient365/grabit/review/dto/CafeReviewDto.java src/main/java/com/gradient365/grabit/review/ReviewService.java src/test/java/com/gradient365/grabit/review/ReviewServiceTest.java
git commit -S -m "feat: add ReviewService.forCafePublic for cafe-wide review list"
```

---

## Task 2: `ReviewService.ratingSummaryPublic` — cafe average rating

**Repo:** `preorderservice`

**Files:**
- Create: `src/main/java/com/gradient365/grabit/review/CafeRatingSummary.java`
- Modify: `src/main/java/com/gradient365/grabit/review/ReviewService.java`
- Modify: `src/test/java/com/gradient365/grabit/review/ReviewServiceTest.java`

**Interfaces:**
- Produces: `CafeRatingSummary(BigDecimal avg, int count)`; `ReviewService.ratingSummaryPublic(int cafeId): CafeRatingSummary`.
- Consumes: same `OrderReviewRepository.findByCafeIdAndCreatedAtAfterOrderByCreatedAtDesc` used by Task 1 (no new query).

- [ ] **Step 1: Create `CafeRatingSummary`**

```java
package com.gradient365.grabit.review;

import java.math.BigDecimal;

/**
 * A cafe's average rating and review count, over every review for the cafe regardless
 * of comment moderation - the star rating itself isn't offensive content, only a
 * free-text comment can be, so a moderated-out comment still counts toward the average
 * (unlike the old {@code ratingSummaryForCafe}, which excluded the whole review).
 */
public record CafeRatingSummary(BigDecimal avg, int count) {}
```

- [ ] **Step 2: Write the failing test** — append to `ReviewServiceTest.java`:

```java
    @Test
    void ratingSummaryPublic_includesReviewsWithUncleanComments() {
        int cafeId = cafe();
        int c1 = customer("Jane Doe");
        int c2 = customer("Sam Roy");
        review(order(cafeId, c1), c1, cafeId, 5, "Great");
        review(order(cafeId, c2), c2, cafeId, 1, "This place is shit");

        CafeRatingSummary summary = reviewService.ratingSummaryPublic(cafeId);

        assertThat(summary.count()).isEqualTo(2);
        assertThat(summary.avg()).isEqualByComparingTo("3.0");
    }

    @Test
    void ratingSummaryPublic_nullAvgForCafeWithNoReviews() {
        int cafeId = cafe();

        CafeRatingSummary summary = reviewService.ratingSummaryPublic(cafeId);

        assertThat(summary.avg()).isNull();
        assertThat(summary.count()).isZero();
    }
```

- [ ] **Step 3: Run test to verify it fails**

Run: `./mvnw -q -Dtest=ReviewServiceTest test`
Expected: FAIL — `ratingSummaryPublic` does not exist.

- [ ] **Step 4: Implement `ratingSummaryPublic`**

In `ReviewService.java`, add imports `import java.math.BigDecimal;` and `import java.math.RoundingMode;`, and add this method next to `forCafePublic`:

```java
    /** Cafe-level rating for the header - see {@link CafeRatingSummary} for why comment
        moderation doesn't affect it. */
    @Transactional(readOnly = true)
    public CafeRatingSummary ratingSummaryPublic(int cafeId) {
        List<OrderReview> reviews = reviewRepo.findByCafeIdAndCreatedAtAfterOrderByCreatedAtDesc(cafeId, sinceFor("all"));
        if (reviews.isEmpty()) return new CafeRatingSummary(null, 0);
        double avg = reviews.stream().mapToInt(OrderReview::getRating).average().orElse(0);
        return new CafeRatingSummary(BigDecimal.valueOf(avg).setScale(1, RoundingMode.HALF_UP), reviews.size());
    }
```

- [ ] **Step 5: Run test to verify it passes**

Run: `./mvnw -q -Dtest=ReviewServiceTest test`
Expected: PASS (4 tests)

- [ ] **Step 6: Commit**

```bash
git add src/main/java/com/gradient365/grabit/review/CafeRatingSummary.java src/main/java/com/gradient365/grabit/review/ReviewService.java src/test/java/com/gradient365/grabit/review/ReviewServiceTest.java
git commit -S -m "feat: add ReviewService.ratingSummaryPublic for cafe average rating"
```

---

## Task 3: Reorder-frequency query + `OrderService.highlyReorderedForCafe`

**Repo:** `preorderservice`

**Files:**
- Create: `src/main/java/com/gradient365/grabit/order/ReorderStatsProjection.java`
- Modify: `src/main/java/com/gradient365/grabit/order/OrderRepository.java`
- Modify: `src/main/java/com/gradient365/grabit/order/OrderService.java`
- Create: `src/test/java/com/gradient365/grabit/order/OrderServiceReorderTest.java`

**Interfaces:**
- Produces: `ReorderStatsProjection { Integer getMenu_item_id(); Long getDistinct_customers(); Long getRepeat_customers(); }`; `OrderRepository.findReorderStatsForCafe(int cafeId): List<ReorderStatsProjection>`; `OrderService.highlyReorderedForCafe(int cafeId): Map<Integer, Boolean>` (keyed by `menu_item_id`).

- [ ] **Step 1: Create `ReorderStatsProjection`**

```java
package com.gradient365.grabit.order;

/** Spring Data projection for the reorder-stats native query. */
public interface ReorderStatsProjection {
    Integer getMenu_item_id();
    Long getDistinct_customers();
    Long getRepeat_customers();
}
```

- [ ] **Step 2: Write the failing test**

```java
package com.gradient365.grabit.order;

import com.gradient365.grabit.AbstractIntegrationTest;
import com.gradient365.grabit.cafe.Cafe;
import com.gradient365.grabit.cafe.CafeRepository;
import com.gradient365.grabit.customer.Customer;
import com.gradient365.grabit.customer.CustomerRepository;
import com.gradient365.grabit.menu.MenuItem;
import com.gradient365.grabit.menu.MenuItemRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import java.math.BigDecimal;
import java.time.LocalTime;
import java.time.OffsetDateTime;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

class OrderServiceReorderTest extends AbstractIntegrationTest {

    @Autowired OrderService orderService;
    @Autowired OrderRepository orders;
    @Autowired OrderItemRepository orderItems;
    @Autowired MenuItemRepository menuItems;
    @Autowired CafeRepository cafes;
    @Autowired CustomerRepository customers;

    private static String nineDigits() {
        return String.format("%09d", System.nanoTime() % 1_000_000_000L);
    }

    private int cafe() {
        Cafe c = new Cafe();
        String unique = UUID.randomUUID().toString();
        c.setSlug("test-cafe-" + unique);
        c.setName("Test Cafe");
        c.setPhone("9" + nineDigits());
        c.setAddress("1 Test Lane");
        c.setCity("Delhi");
        c.setOpeningTime(LocalTime.of(8, 0));
        c.setClosingTime(LocalTime.of(22, 0));
        c.setActive(true);
        c.setCashfreeMerchantId("grabit_cafe_" + unique);
        c.setCashfreeMerchantStatus("MIN_KYC_APPROVED");
        c.setCreatedAt(OffsetDateTime.now());
        return cafes.save(c).getId();
    }

    private int customer() {
        Customer cu = new Customer();
        cu.setPhone("8" + nineDigits());
        cu.setCreatedAt(OffsetDateTime.now());
        return customers.save(cu).getId();
    }

    private int menuItem(int cafeId, String name) {
        MenuItem item = new MenuItem();
        item.setCafeId(cafeId);
        item.setName(name);
        item.setPrice(new BigDecimal("100.00"));
        item.setCategory("drinks");
        item.setAvailable(true);
        item.setSortOrder(1);
        item.setCreatedAt(OffsetDateTime.now());
        item.setUpdatedAt(OffsetDateTime.now());
        return menuItems.save(item).getId();
    }

    private void order(int cafeId, int customerId, int menuItemId, OrderStatus status) {
        Order o = new Order();
        o.setCafeId(cafeId);
        o.setCustomerId(customerId);
        o.setStatus(status);
        o.setPaymentMethod(PaymentMethod.counter);
        o.setPaymentStatus(PaymentStatus.paid);
        o.setTotalAmount(new BigDecimal("100.00"));
        o.setCreatedAt(OffsetDateTime.now());
        o.setUpdatedAt(OffsetDateTime.now());
        int orderId = orders.save(o).getId();
        OrderItem oi = new OrderItem();
        oi.setOrderId(orderId);
        oi.setMenuItemId(menuItemId);
        oi.setMenuItemName("item");
        oi.setQuantity(1);
        oi.setUnitPrice(new BigDecimal("100.00"));
        orderItems.save(oi);
    }

    @Test
    void highlyReordered_trueAtFiveCustomersThirtyPercentRepeat() {
        int cafeId = cafe();
        int itemId = menuItem(cafeId, "Cold Coffee");
        // 5 distinct customers order it; 2 of them (40%) order it a second time.
        for (int i = 0; i < 5; i++) {
            int customerId = customer();
            order(cafeId, customerId, itemId, OrderStatus.completed);
            if (i < 2) order(cafeId, customerId, itemId, OrderStatus.completed);
        }

        Map<Integer, Boolean> flags = orderService.highlyReorderedForCafe(cafeId);

        assertThat(flags.get(itemId)).isTrue();
    }

    @Test
    void highlyReordered_falseBelowCustomerFloorEvenAt100PercentRepeat() {
        int cafeId = cafe();
        int itemId = menuItem(cafeId, "Cold Coffee");
        // Only 4 distinct customers, all of whom reorder - repeat rate is 100% but the
        // sample floor (5) isn't met.
        for (int i = 0; i < 4; i++) {
            int customerId = customer();
            order(cafeId, customerId, itemId, OrderStatus.completed);
            order(cafeId, customerId, itemId, OrderStatus.completed);
        }

        Map<Integer, Boolean> flags = orderService.highlyReorderedForCafe(cafeId);

        assertThat(flags.get(itemId)).isFalse();
    }

    @Test
    void highlyReordered_ignoresCancelledOrders() {
        int cafeId = cafe();
        int itemId = menuItem(cafeId, "Cold Coffee");
        for (int i = 0; i < 5; i++) {
            int customerId = customer();
            order(cafeId, customerId, itemId, OrderStatus.completed);
            // Would push repeat rate over 30% if counted - it must not be.
            order(cafeId, customerId, itemId, OrderStatus.cancelled);
        }

        Map<Integer, Boolean> flags = orderService.highlyReorderedForCafe(cafeId);

        assertThat(flags.get(itemId)).isFalse();
    }
}
```

Add `import java.util.Map;` to the imports.

- [ ] **Step 3: Run test to verify it fails**

Run: `./mvnw -q -Dtest=OrderServiceReorderTest test`
Expected: FAIL — `highlyReorderedForCafe` does not exist on `OrderService`.

- [ ] **Step 4: Add the native query to `OrderRepository`**

In `OrderRepository.java`, add this method (place it after `findTopItemsRaw`):

```java
    /**
     * Per-item reorder signal for a cafe: how many distinct customers ordered it, and
     * how many of those ordered it 2+ times. Same "real order" filter as
     * {@link #findTopItemsRaw}.
     */
    @Query(value = """
            WITH customer_item_orders AS (
                SELECT oi.menu_item_id, o.customer_id, COUNT(DISTINCT o.id) AS order_count
                FROM grabit_order_items oi
                JOIN grabit_orders o ON o.id = oi.order_id
                WHERE o.cafe_id = :cafeId
                  AND o.status NOT IN ('cancelled', 'pending')
                GROUP BY oi.menu_item_id, o.customer_id
            )
            SELECT menu_item_id,
                   COUNT(*) AS distinct_customers,
                   COUNT(*) FILTER (WHERE order_count >= 2) AS repeat_customers
            FROM customer_item_orders
            GROUP BY menu_item_id
            """, nativeQuery = true)
    List<ReorderStatsProjection> findReorderStatsForCafe(@Param("cafeId") int cafeId);
```

- [ ] **Step 5: Implement `OrderService.highlyReorderedForCafe`**

In `OrderService.java`, add these constants near the top of the class (with the other fields) and the method next to `getTopItems`:

```java
    /** Minimum distinct customers before a repeat rate means anything - stops one
        regular from flagging a niche item they alone reorder. */
    private static final int HIGHLY_REORDERED_MIN_CUSTOMERS = 5;
    /** Share of an item's customers who came back for it at least once more. */
    private static final double HIGHLY_REORDERED_MIN_REPEAT_RATE = 0.30;
```

```java
    /**
     * Which of a cafe's menu items are "highly reordered" - purely from order-frequency
     * data, with no cafe/staff input (unlike is_bestseller, which the cafe sets via
     * Omega menu push).
     */
    @Transactional(readOnly = true)
    public Map<Integer, Boolean> highlyReorderedForCafe(int cafeId) {
        return orderRepo.findReorderStatsForCafe(cafeId).stream()
                .collect(Collectors.toMap(ReorderStatsProjection::getMenu_item_id,
                        p -> p.getDistinct_customers() >= HIGHLY_REORDERED_MIN_CUSTOMERS
                                && (double) p.getRepeat_customers() / p.getDistinct_customers() >= HIGHLY_REORDERED_MIN_REPEAT_RATE));
    }
```

(`Collectors` and `Map` are already imported in `OrderService.java` via `java.util.*`.)

- [ ] **Step 6: Run test to verify it passes**

Run: `./mvnw -q -Dtest=OrderServiceReorderTest test`
Expected: PASS (3 tests)

- [ ] **Step 7: Commit**

```bash
git add src/main/java/com/gradient365/grabit/order/ReorderStatsProjection.java src/main/java/com/gradient365/grabit/order/OrderRepository.java src/main/java/com/gradient365/grabit/order/OrderService.java src/test/java/com/gradient365/grabit/order/OrderServiceReorderTest.java
git commit -S -m "feat: add OrderService.highlyReorderedForCafe reorder-frequency query"
```

---

## Task 4: Public `GET /api/grabit/cafes/{slug}/reviews` endpoint

**Repo:** `preorderservice`

**Files:**
- Create: `src/main/java/com/gradient365/grabit/review/dto/CafeReviewsResponse.java`
- Modify: `src/main/java/com/gradient365/grabit/cafe/CafeController.java`
- Modify: `src/main/java/com/gradient365/grabit/config/SecurityConfig.java`
- Create: `src/test/java/com/gradient365/grabit/cafe/CafeControllerReviewsTest.java`

**Interfaces:**
- Consumes: `ReviewService.forCafePublic` (Task 1), `ReviewService.ratingSummaryPublic` (Task 2), `CafeService.getActiveBySlug(String)` (existing).
- Produces: `CafeReviewsResponse(BigDecimal avg_rating, Integer review_count, List<CafeReviewDto> reviews)`; `GET /api/grabit/cafes/{slug}/reviews`, public (no auth).

- [ ] **Step 1: Create `CafeReviewsResponse`**

```java
package com.gradient365.grabit.review.dto;

import java.math.BigDecimal;
import java.util.List;

public record CafeReviewsResponse(BigDecimal avg_rating, Integer review_count, List<CafeReviewDto> reviews) {}
```

- [ ] **Step 2: Write the failing test**

```java
package com.gradient365.grabit.cafe;

import com.gradient365.grabit.AbstractIntegrationTest;
import com.gradient365.grabit.review.dto.CafeReviewsResponse;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.web.client.TestRestTemplate;

import java.time.LocalTime;
import java.time.OffsetDateTime;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

class CafeControllerReviewsTest extends AbstractIntegrationTest {

    @Autowired TestRestTemplate rest;
    @Autowired CafeRepository cafes;

    @Test
    void reviews_publicAndEmptyForFreshCafe() {
        String slug = "test-cafe-" + UUID.randomUUID();
        Cafe c = new Cafe();
        c.setSlug(slug);
        c.setName("Test Cafe");
        c.setPhone("9" + String.format("%09d", System.nanoTime() % 1_000_000_000L));
        c.setAddress("1 Test Lane");
        c.setCity("Delhi");
        c.setOpeningTime(LocalTime.of(8, 0));
        c.setClosingTime(LocalTime.of(22, 0));
        c.setActive(true);
        c.setCashfreeMerchantId("grabit_cafe_" + UUID.randomUUID());
        c.setCashfreeMerchantStatus("MIN_KYC_APPROVED");
        c.setCreatedAt(OffsetDateTime.now());
        cafes.save(c);

        CafeReviewsResponse body = rest.getForObject(
                "/api/grabit/cafes/{slug}/reviews", CafeReviewsResponse.class, slug);

        assertThat(body.avg_rating()).isNull();
        assertThat(body.review_count()).isZero();
        assertThat(body.reviews()).isEmpty();
    }
}
```

- [ ] **Step 3: Run test to verify it fails**

Run: `./mvnw -q -Dtest=CafeControllerReviewsTest test`
Expected: FAIL — 404, endpoint doesn't exist yet.

- [ ] **Step 4: Add the endpoint**

In `CafeController.java`:
- Add imports: `import com.gradient365.grabit.review.ReviewService;`, `import com.gradient365.grabit.review.CafeRatingSummary;`, `import com.gradient365.grabit.review.dto.CafeReviewDto;`, `import com.gradient365.grabit.review.dto.CafeReviewsResponse;`, `import org.springframework.http.CacheControl;`, `import java.time.Duration;`.
- Change the constructor to also take and store `ReviewService reviewService`:

```java
    private final CafeService cafeService;
    private final OmegaPushService omegaPushService;
    private final ReviewService reviewService;

    public CafeController(CafeService cafeService, OmegaPushService omegaPushService, ReviewService reviewService) {
        this.cafeService = cafeService;
        this.omegaPushService = omegaPushService;
        this.reviewService = reviewService;
    }
```

- Add the endpoint (after `status`):

```java
    /** Public: this cafe's reviews and average rating, for the customer-facing reviews sheet. */
    @GetMapping("/cafes/{slug}/reviews")
    public ResponseEntity<CafeReviewsResponse> reviews(@PathVariable String slug) {
        Cafe cafe = cafeService.getActiveBySlug(slug);
        CafeRatingSummary summary = reviewService.ratingSummaryPublic(cafe.getId());
        List<CafeReviewDto> reviews = reviewService.forCafePublic(cafe.getId());
        return ResponseEntity.ok()
                .cacheControl(CacheControl.maxAge(Duration.ofSeconds(60)).cachePublic())
                .body(new CafeReviewsResponse(summary.avg(), summary.count(), reviews));
    }
```

- [ ] **Step 5: Permit the endpoint in `SecurityConfig`**

In `SecurityConfig.java`, add `"/api/grabit/cafes/*/reviews"` to the public-catalogue-reads `permitAll` list (the block containing `/cafes/*/status`, `/cafes/*/delivery-quote`):

```java
                .requestMatchers(HttpMethod.GET,
                                 "/api/grabit/cafes",
                                 "/api/grabit/cafes/search",
                                 "/api/grabit/cafes/*/status",
                                 "/api/grabit/cafes/*/reviews",
                                 "/api/grabit/cafes/*/delivery-quote",
                                 "/api/grabit/menu/**",
                                 "/api/grabit/slots/**").permitAll()
```

- [ ] **Step 6: Run test to verify it passes**

Run: `./mvnw -q -Dtest=CafeControllerReviewsTest test`
Expected: PASS

- [ ] **Step 7: Commit**

```bash
git add src/main/java/com/gradient365/grabit/review/dto/CafeReviewsResponse.java src/main/java/com/gradient365/grabit/cafe/CafeController.java src/main/java/com/gradient365/grabit/config/SecurityConfig.java src/test/java/com/gradient365/grabit/cafe/CafeControllerReviewsTest.java
git commit -S -m "feat: add public GET /cafes/{slug}/reviews endpoint"
```

---

## Task 5: Wire cafe rating + reorder flag into the menu response; delete old per-item rating machinery

**Repo:** `preorderservice`

**Files:**
- Modify: `src/main/java/com/gradient365/grabit/menu/dto/MenuItemDto.java`
- Modify: `src/main/java/com/gradient365/grabit/menu/dto/MenuCafeSummary.java`
- Modify: `src/main/java/com/gradient365/grabit/menu/MenuService.java`
- Modify: `src/main/java/com/gradient365/grabit/menu/MenuController.java`
- Modify: `src/main/java/com/gradient365/grabit/review/ReviewService.java`
- Modify: `src/main/java/com/gradient365/grabit/review/OrderReviewRepository.java`
- Delete: `src/main/java/com/gradient365/grabit/review/ItemRatingSummary.java`
- Delete: `src/main/java/com/gradient365/grabit/review/dto/MenuItemReviewDto.java`
- Modify: `src/test/java/com/gradient365/grabit/menu/*` (only if a test references the removed fields — see Step 6)

**Interfaces:**
- Consumes: `ReviewService.ratingSummaryPublic` (Task 2), `OrderService.highlyReorderedForCafe` (Task 3).
- Produces: `MenuItemDto` gains `highlyReordered: boolean` (wire: `highly_reordered`), loses `reviewAvg`/`reviewCount`. `MenuCafeSummary` gains `avgRating: BigDecimal`, `reviewCount: Integer` (wire: `avg_rating`, `review_count`).

- [ ] **Step 1: Update `MenuItemDto`**

Replace the last two record components:

```java
public record MenuItemDto(
        Integer id,
        Integer cafeId,
        String name,
        String description,
        BigDecimal price,
        BigDecimal mrpPrice,
        String category,
        String imageUrl,
        @JsonProperty("is_available") boolean isAvailable,
        @JsonProperty("is_bestseller") boolean isBestseller,
        Integer subcategoryId,
        String subcategoryName,
        Integer sortOrder,
        Integer prepTimeMinutes,
        /** Purely order-frequency-derived - see OrderService.highlyReorderedForCafe. */
        boolean highlyReordered
) {}
```

- [ ] **Step 2: Update `MenuCafeSummary`**

Add two fields at the end of the record component list:

```java
        BigDecimal latitude,
        BigDecimal longitude,
        String city,
        /** Null when the cafe has no reviews yet. */
        BigDecimal avgRating,
        Integer reviewCount
) {}
```

- [ ] **Step 3: Update `MenuService`**

- Change the import `import com.gradient365.grabit.review.ItemRatingSummary;` to `import com.gradient365.grabit.review.CafeRatingSummary;`, and add `import com.gradient365.grabit.order.OrderService;`.
- Add `OrderService orderService` to the constructor:

```java
    private final MenuItemRepository menuItemRepository;
    private final CafeService cafeService;
    private final MenuSubcategoryRepository menuSubcategoryRepository;
    private final MenuAddonRepository menuAddonRepository;
    private final MenuVariationRepository menuVariationRepository;
    private final MenuOptionGroupRepository menuOptionGroupRepository;
    private final MenuOptionRepository menuOptionRepository;
    private final ReviewService reviewService;
    private final OrderService orderService;

    public MenuService(MenuItemRepository menuItemRepository, CafeService cafeService,
                        MenuSubcategoryRepository menuSubcategoryRepository,
                        MenuAddonRepository menuAddonRepository,
                        MenuVariationRepository menuVariationRepository,
                        MenuOptionGroupRepository menuOptionGroupRepository,
                        MenuOptionRepository menuOptionRepository,
                        ReviewService reviewService,
                        OrderService orderService) {
        this.menuItemRepository = menuItemRepository;
        this.cafeService = cafeService;
        this.menuSubcategoryRepository = menuSubcategoryRepository;
        this.menuAddonRepository = menuAddonRepository;
        this.menuVariationRepository = menuVariationRepository;
        this.menuOptionGroupRepository = menuOptionGroupRepository;
        this.menuOptionRepository = menuOptionRepository;
        this.reviewService = reviewService;
        this.orderService = orderService;
    }
```

- Replace `getPublicMenu`'s rating line and cafe-summary construction:

```java
    @Cacheable(cacheNames = CacheConfig.MENU_CACHE, key = "#slug")
    public MenuResponse getPublicMenu(String slug) {
        Cafe cafe = cafeService.getActiveBySlug(slug);
        Map<Integer, String> subNames = subcategoryNamesByCafe(cafe.getId());
        CafeRatingSummary ratingSummary = reviewService.ratingSummaryPublic(cafe.getId());
        Map<Integer, Boolean> reorderFlags = orderService.highlyReorderedForCafe(cafe.getId());
        List<MenuItem> rawItems = menuItemRepository.findAvailableOrdered(cafe.getId());
        List<MenuItemDto> items = rawItems.stream().map(m -> toDto(m, subNames, reorderFlags)).toList();
        List<Integer> subcategoryIds = rawItems.stream()
                .map(MenuItem::getSubcategoryId)
                .filter(java.util.Objects::nonNull)
                .distinct()
                .toList();
        List<MenuAddonDto> addons = subcategoryIds.stream()
                .flatMap(sid -> menuAddonRepository.findBySubcategoryIdOrderBySortOrderAsc(sid).stream())
                .filter(MenuAddon::isAvailable)
                .map(this::toAddonDto)
                .toList();
        MenuCafeSummary cafeSummary = new MenuCafeSummary(
                cafe.getId(), cafe.getName(), cafe.getOpeningTime(), cafe.getClosingTime(),
                cafeService.weeklyHours(cafe.getId()),
                cafe.getLogoUrl(), cafe.getCoverUrl(), cafe.isDeliveryEnabled(),
                cafe.getLatitude(), cafe.getLongitude(), cafe.getCity(),
                ratingSummary.avg(), ratingSummary.count());
        List<Integer> itemIds = rawItems.stream().map(MenuItem::getId).toList();
        return new MenuResponse(cafeSummary, items, addons, variationsFor(itemIds), optionGroupsFor(itemIds));
    }
```

- Replace the `toDto` overloads (the ones taking rating data) with reorder-flag versions:

```java
    private MenuItemDto toDto(MenuItem m, Map<Integer, String> subNames, Map<Integer, Boolean> reorderFlags) {
        return toDto(m, m.getSubcategoryId() == null ? null : subNames.get(m.getSubcategoryId()),
                reorderFlags.getOrDefault(m.getId(), false));
    }

    private MenuItemDto toDto(MenuItem m, String subcategoryName, boolean highlyReordered) {
        return new MenuItemDto(
                m.getId(),
                m.getCafeId(),
                m.getName(),
                m.getDescription(),
                m.getPrice(),
                m.getMrpPrice(),
                m.getCategory(),
                m.getImageUrl(),
                m.isAvailable(),
                m.isBestseller(),
                m.getSubcategoryId(),
                subcategoryName,
                m.getSortOrder(),
                m.getPrepTimeMinutes(),
                highlyReordered);
    }
```

  Two other private overloads (used by the staff/search paths) call the 3-arg `toDto` with `null` as the third (rating) argument today; since that parameter is now a primitive `boolean` (not a nullable `ItemRatingSummary`), `null` no longer compiles — change both call sites to pass `false`:

```java
    private MenuItemDto toDto(MenuItem m) {
        String subName = m.getSubcategoryId() == null ? null
                : menuSubcategoryRepository.findById(m.getSubcategoryId()).map(MenuSubcategory::getName).orElse(null);
        return toDto(m, subName, false);
    }

    private MenuItemDto toDto(MenuItem m, Map<Integer, String> subNames) {
        return toDto(m, m.getSubcategoryId() == null ? null : subNames.get(m.getSubcategoryId()), false);
    }
```

- [ ] **Step 4: Remove the item-reviews endpoint from `MenuController`**

Remove the `itemReviews` method and the now-unused `ReviewService` field/import/constructor parameter:

```java
public class MenuController {

    private final MenuService menuService;

    public MenuController(MenuService menuService) {
        this.menuService = menuService;
    }
```

Delete the `itemReviews` method and the imports `com.gradient365.grabit.review.ReviewService` and `com.gradient365.grabit.review.dto.MenuItemReviewDto` from `MenuController.java`.

- [ ] **Step 5: Delete the now-unused review/menu-rating code**

- In `ReviewService.java`: delete the `forMenuItem` and `ratingSummaryForCafe` methods, and delete the now-unused `import com.gradient365.grabit.review.dto.MenuItemReviewDto;` line (`ItemRatingSummary` needs no import removal — it's in the same `review` package as `ReviewService`).
- Delete `src/main/java/com/gradient365/grabit/review/ItemRatingSummary.java`.
- Delete `src/main/java/com/gradient365/grabit/review/dto/MenuItemReviewDto.java`.
- In `OrderReviewRepository.java`: delete `findSingleItemReviewRowsForCafe`, `findSingleItemReviewsForMenuItem`, and the `CafeItemReviewRow` interface.

- [ ] **Step 6: Build and run the full backend test suite**

Run: `./mvnw -q test`
Expected: PASS, no compile errors. (A prior grep confirmed no test file references `ItemRatingSummary`, `ratingSummaryForCafe`, `forMenuItem`, `MenuItemReviewDto`, `findSingleItemReviewRowsForCafe`, or `findSingleItemReviewsForMenuItem` — if the full run surfaces one anyway, delete or update that reference to match this task's changes before proceeding.)

- [ ] **Step 7: Commit**

```bash
git add src/main/java/com/gradient365/grabit/menu/dto/MenuItemDto.java src/main/java/com/gradient365/grabit/menu/dto/MenuCafeSummary.java src/main/java/com/gradient365/grabit/menu/MenuService.java src/main/java/com/gradient365/grabit/menu/MenuController.java src/main/java/com/gradient365/grabit/review/ReviewService.java src/main/java/com/gradient365/grabit/review/OrderReviewRepository.java
git add -A src/main/java/com/gradient365/grabit/review/ItemRatingSummary.java src/main/java/com/gradient365/grabit/review/dto/MenuItemReviewDto.java
git commit -S -m "feat: embed cafe rating + highly_reordered in menu response, remove per-item rating"
```

---

## Task 6: Frontend — remove per-item star, add "Highly reordered" tag on grid card

**Repo:** `grabitui`

**Files:**
- Modify: `src/app/[slug]/(customer)/MenuClient.tsx`

**Interfaces:**
- Consumes: `MenuItemDto.highly_reordered` (Task 5, wire field name).

- [ ] **Step 1: Update the local rating type**

Replace the `MenuItemWithRating` type (around line 57):

```ts
/** Data-driven, cafe-independent - see preorderservice's OrderService.highlyReorderedForCafe.
    Not part of the shared package type since nothing outside this grid needs it. */
type MenuItemWithRating = GrabbitMenuItem & { highly_reordered?: boolean };
```

- [ ] **Step 2: Replace the star block with the "Highly reordered" tag**

Replace the `item.review_count`-guarded block (around line 740):

```tsx
                      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 6, minHeight: 36 }}>
                        <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--gb-text)', lineHeight: 1.3, flex: 1, minWidth: 0, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{item.name}</div>
                        {item.highly_reordered && (
                          <div style={{ display: 'flex', alignItems: 'center', gap: 3, flex: 'none', marginTop: 2, background: 'var(--gb-green-tint)', color: 'var(--gb-green)', fontSize: 10.5, fontWeight: 800, padding: '3px 7px', borderRadius: 999 }}>
                            <MS name="autorenew" size={11} fill color="var(--gb-green)" />
                            Highly reordered
                          </div>
                        )}
                      </div>
```

(`--gb-green: #38743F` and `--gb-green-tint: #F1F6EF` are already defined in `src/app/globals.css:376-378` and used elsewhere in this file, e.g. the discount-offer `% OFF` label — no new CSS needed.)

- [ ] **Step 3: Manually verify in the dev preview**

Run: `npm run dev` (or use the existing preview server), open a cafe's menu page. Confirm: no ★avg(count) shows on any item card any more; the "Highly reordered" pill does not render for any item yet (backend always returns `highly_reordered: false` until Task 5's data exists for that cafe — this is expected at this point).

- [ ] **Step 4: Commit**

```bash
git add src/app/\[slug\]/\(customer\)/MenuClient.tsx
git commit -S -m "feat: replace per-item star with data-driven Highly reordered tag"
```

---

## Task 7: Frontend — cafe-header rating + `CafeReviewsSheet`

**Repo:** `grabitui`

**Files:**
- Create: `src/components/gb/CafeReviewsSheet.tsx`
- Modify: `src/app/[slug]/(customer)/MenuClient.tsx`

**Interfaces:**
- Consumes: `GET /api/proxy/grabit/cafes/{slug}/reviews` → `{avg_rating: number|null, review_count: number, reviews: {rating, tags, comment, reviewer_first_name, items, created_at}[]}` (Task 4; already reachable through the existing catch-all proxy at `src/app/api/proxy/[...path]/route.ts` — no proxy changes needed).
- Produces: `CafeReviewsSheet` component, `{cafeSlug, cafeName, onClose}: {cafeSlug: string; cafeName: string; onClose: () => void}`.

- [ ] **Step 1: Create `CafeReviewsSheet.tsx`**

Modeled directly on `ReviewSheet.tsx`'s bottom-sheet shell (drag handle, spring transition, scrim) so it reads as the same app, not a new one:

```tsx
'use client';
import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { MS } from '@/components/gb/kit';

interface CafeReview {
  rating: number;
  tags: string[];
  comment: string | null;
  reviewer_first_name: string;
  items: string;
  created_at: string;
}

interface CafeReviewsResponse {
  avg_rating: number | null;
  review_count: number;
  reviews: CafeReview[];
}

function relativeDate(iso: string): string {
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
  if (days <= 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 30) return `${days}d ago`;
  return new Date(iso).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });
}

export function CafeReviewsSheet({ cafeSlug, cafeName, onClose }: {
  cafeSlug: string;
  cafeName: string;
  onClose: () => void;
}) {
  const [data, setData] = useState<CafeReviewsResponse | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, []);

  function load() {
    setFailed(false);
    setData(null);
    fetch(`/api/proxy/grabit/cafes/${cafeSlug}/reviews`)
      .then(r => (r.ok ? r.json() : Promise.reject()))
      .then((d: CafeReviewsResponse) => setData(d))
      .catch(() => setFailed(true));
  }

  useEffect(load, [cafeSlug]);

  return (
    <motion.div
      className="gb-app"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      style={{ position: 'fixed', inset: 0, zIndex: 90, background: 'rgba(24,14,5,.5)', display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}
      onClick={onClose}
    >
      <motion.div
        drag="y"
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0, bottom: 0.6 }}
        onDragEnd={(_, info) => { if (info.offset.y > 110) onClose(); }}
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', damping: 30, stiffness: 320 }}
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%', height: '72dvh', background: 'var(--gb-surface)',
          borderTopLeftRadius: 24, borderTopRightRadius: 24, boxShadow: '0 -18px 48px rgba(30,15,5,.28)',
          display: 'flex', flexDirection: 'column', overflow: 'hidden', position: 'relative',
        }}
      >
        <div style={{ padding: '10px 0 4px' }}>
          <div style={{ width: 44, height: 5, borderRadius: 999, background: 'var(--gb-line-3)', margin: '0 auto', cursor: 'grab' }} />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '4px 18px 12px' }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="gb-serif" style={{ fontSize: 19, fontWeight: 500, lineHeight: 1.2 }}>{cafeName}</div>
            {data && data.review_count > 0 && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 2 }}>
                <MS name="star" size={14} fill color="#E0A62E" />
                <span style={{ fontSize: 13, fontWeight: 800, color: 'var(--gb-text)' }}>{data.avg_rating}</span>
                <span style={{ fontSize: 12, color: 'var(--gb-muted-2)', fontWeight: 600 }}>({data.review_count} reviews)</span>
              </div>
            )}
          </div>
          <button onClick={onClose} aria-label="Close" style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 6 }}>
            <MS name="close" size={22} color="var(--gb-icon)" />
          </button>
        </div>

        <div style={{ flex: 1, overflowY: 'auto', padding: '0 18px 18px' }}>
          {failed && (
            <div style={{ textAlign: 'center', padding: '40px 10px' }}>
              <div style={{ fontSize: 13.5, color: 'var(--gb-muted)', fontWeight: 600, marginBottom: 12 }}>Couldn't load reviews.</div>
              <button onClick={load} style={{ border: '1px solid var(--gb-line-2)', background: '#fff', color: 'var(--gb-text)', fontSize: 13, fontWeight: 700, padding: '8px 16px', borderRadius: 999, cursor: 'pointer' }}>Retry</button>
            </div>
          )}

          {!failed && data && data.reviews.length === 0 && (
            <div style={{ textAlign: 'center', padding: '40px 10px', fontSize: 13.5, color: 'var(--gb-muted)', fontWeight: 600 }}>No reviews yet.</div>
          )}

          {!failed && data && data.reviews.map((r, i) => (
            <div key={i} style={{ padding: '14px 0', borderTop: i === 0 ? 'none' : '1px solid var(--gb-line-2)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{ display: 'flex', gap: 1 }}>
                  {[1, 2, 3, 4, 5].map(n => (
                    <MS key={n} name="star" size={13} fill color={n <= r.rating ? '#E0A62E' : 'var(--gb-line-3)'} />
                  ))}
                </div>
                <span style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--gb-text)' }}>{r.reviewer_first_name}</span>
                <span style={{ fontSize: 11.5, color: 'var(--gb-muted-2)', marginLeft: 'auto' }}>{relativeDate(r.created_at)}</span>
              </div>
              {r.items && (
                <div style={{ fontSize: 11.5, color: 'var(--gb-muted-2)', fontWeight: 600, marginTop: 4 }}>{r.items}</div>
              )}
              {r.comment && (
                <div style={{ fontSize: 13, color: 'var(--gb-text)', lineHeight: 1.45, marginTop: 6 }}>{r.comment}</div>
              )}
            </div>
          ))}
        </div>
      </motion.div>
    </motion.div>
  );
}
```

- [ ] **Step 2: Wire the cafe-header trigger in `MenuClient.tsx`**

- Add the import: `import { CafeReviewsSheet } from '@/components/gb/CafeReviewsSheet';`
- Extend the cafe prop type next to `MenuItemWithRating`:

```ts
type CafeWithRating = GrabbitCafe & { avg_rating?: number | null; review_count?: number };
```

  and change `Props.cafe: GrabbitCafe` to `Props.cafe: CafeWithRating`.
- Add state near the component's other `useState` calls: `const [reviewsOpen, setReviewsOpen] = useState(false);`
- The cafe name renders at line 465, inside the cover-photo hero's white-text overlay (`position: 'absolute', bottom: 18, ...`, `color: '#fff'`), immediately followed by the "Order ahead · Skip the queue" subtitle at line 466. Add the rating row as a third line in that same overlay, right after the subtitle `</div>` and before the hero `</div>` that closes it — it must use light/translucent colors (`#fff`, `rgba(255,255,255,...)`), not the dark `var(--gb-text)`/`var(--gb-muted)` tokens used elsewhere in this file, because it sits on the same dark photo gradient as the name and subtitle above it:

```tsx
          <div className="gb-serif" style={{ fontSize: 30, fontWeight: 500, lineHeight: 1.05 }}>{cafe.name}</div>
          <div style={{ fontSize: 13.5, fontWeight: 500, color: 'rgba(255,255,255,.85)', marginTop: 4 }}>Order ahead · Skip the queue</div>
          {cafe.review_count != null && cafe.review_count > 0 && (
            <button
              onClick={() => setReviewsOpen(true)}
              style={{ display: 'flex', alignItems: 'center', gap: 4, background: 'none', border: 'none', cursor: 'pointer', padding: 0, marginTop: 6 }}
            >
              <MS name="star" size={13} fill color="#E0A62E" />
              <span style={{ fontSize: 13, fontWeight: 800, color: '#fff' }}>{cafe.avg_rating}</span>
              <span style={{ fontSize: 12, color: 'rgba(255,255,255,.75)', fontWeight: 600 }}>({cafe.review_count} reviews)</span>
            </button>
          )}
```

  (Only the two `<div>` lines shown are pre-existing — copy them verbatim as the anchor, then insert the new `{cafe.review_count ...}` block directly after them, still inside the same `position: 'absolute'` wrapper that starts at line 464 and closes at line 467.)

- Render the sheet conditionally near the file's other conditionally-rendered sheets (alongside `CustomizeSheet`/`PairingSheet`):

```tsx
{reviewsOpen && (
  <CafeReviewsSheet cafeSlug={slug} cafeName={cafe.name} onClose={() => setReviewsOpen(false)} />
)}
```

- [ ] **Step 3: Manually verify in the dev preview**

Open a cafe's menu page. Confirm: the ★avg (count) row appears in the cafe header only when `review_count > 0`; tapping it opens the sheet with a spring-in animation matching `ReviewSheet`; the sheet lists reviews with stars, reviewer first name, ordered items, comment, and relative date; dragging the sheet down past the threshold or tapping the scrim closes it; killing the network (devtools offline) and reopening shows the failed state with a working Retry button.

- [ ] **Step 4: Commit**

```bash
git add src/components/gb/CafeReviewsSheet.tsx src/app/\[slug\]/\(customer\)/MenuClient.tsx
git commit -S -m "feat: add cafe-header rating and reviews sheet"
```

---

## Task 8: Frontend — remove per-item rating UI from `CustomizeSheet.tsx`

**Repo:** `grabitui`

**Files:**
- Modify: `src/components/gb/CustomizeSheet.tsx`

- [ ] **Step 1: Remove the reviews fetch**

Delete lines 83–92 (the `reviews` state and its `useEffect` fetching `/api/proxy/grabit/menu/item/${item.id}/reviews`):

```ts
  const [reviews, setReviews] = useState<ItemReview[] | null>(null);
  useEffect(() => {
    let cancelled = false;
    setReviews(null);
    fetch(`/api/proxy/grabit/menu/item/${item.id}/reviews`)
      .then(r => (r.ok ? r.json() : []))
      .then((data: ItemReview[]) => { if (!cancelled) setReviews(data); })
      .catch(() => { if (!cancelled) setReviews([]); });
    return () => { cancelled = true; };
  }, [item.id]);
```

- [ ] **Step 2: Remove the two render call sites**

Delete `{reviews && reviews.length > 0 && <RatingBadge reviews={reviews} />}` (in the name row) and `{reviews && reviews.length > 0 && <ReviewsSection reviews={reviews} />}` (below the bestseller/description block). Leave everything else in those two JSX blocks (`Veg`, `item.name`, the bestseller badge, `cleanDescription`) untouched.

- [ ] **Step 3: Remove the now-unused types and components**

Delete the `ItemReview` interface, the `RatingBadge` function, and the `ReviewsSection` function (the three consecutive blocks with the "Reviews from single-item orders only" doc comment through the end of `ReviewsSection`'s closing brace).

- [ ] **Step 4: Check for now-unused imports**

`useEffect` is still used elsewhere in this file (confirm with `grep -n useEffect` — if this was the only use, remove it from the import line at the top; otherwise leave it).

- [ ] **Step 5: Manually verify in the dev preview**

Open a cafe's menu page, tap an item to open its customize sheet. Confirm: no star badge next to the item name, no "Reviews (n)" section anywhere in the sheet, the rest of the sheet (variations, add-ons, bestseller badge, description, quantity, add-to-cart) behaves exactly as before.

- [ ] **Step 6: Commit**

```bash
git add src/components/gb/CustomizeSheet.tsx
git commit -S -m "chore: remove per-item rating UI from CustomizeSheet"
```
