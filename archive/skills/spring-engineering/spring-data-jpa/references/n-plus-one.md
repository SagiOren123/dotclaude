# The N+1 problem

Source: Hibernate ORM 7 user guide (fetching), Spring Data JPA reference (`@EntityGraph`,
projections).

## How it happens

```java
List<Order> orders = orderRepository.findAll();     // 1 select
for (Order o : orders) {
    log.info(o.getCustomer().getName());            // N selects — one per order
}
```

`customer` is lazy (correctly). Each first access on a different order fires its own `select`. One
hundred orders → 101 queries. The code is correct Java and passes a test with two rows; it falls over
at production volume. This is the single most common Spring persistence defect.

## The fix is per query, not per entity

Do **not** make the association `EAGER` — that N+1s (or over-joins) every other query too. Fetch the
association only in the query that needs it.

**Fetch join in JPQL:**

```java
@Query("select o from Order o join fetch o.customer where o.status = :status")
List<Order> findByStatusWithCustomer(OrderStatus status);
```

**`@EntityGraph`** — same effect, declarative, composes with derived queries:

```java
@EntityGraph(attributePaths = {"customer", "items"})
List<Order> findByStatus(OrderStatus status);
```

One `select` with joins, no fan-out.

## The two traps of fetch joins

- **Pagination + `join fetch` of a collection = in-memory paging.** Hibernate cannot both `join fetch`
  a `@OneToMany` and apply `limit` in SQL, so it fetches *everything* and paginates in memory (and
  warns `HHH000104`). For a paged query that needs a collection, fetch IDs page-by-page first, then
  load the collections for that page — or use `@BatchSize`.
- **Two collection fetch joins = a cartesian product.** `join fetch o.items join fetch o.tags`
  multiplies rows. Fetch one collection per query, or use `@EntityGraph` with `@BatchSize` on the
  others.

## `@BatchSize` — when a fetch join does not fit

```java
@OneToMany(mappedBy = "order")
@BatchSize(size = 50)
private List<OrderItem> items;
```

Turns N+1 into N/50 + 1: Hibernate loads the lazy collections in batches (`where order_id in (?, ?, …)`)
instead of one at a time. The safety net for paths you cannot fetch-join.

## Projections skip the entity entirely

When a use case needs three columns, do not load the whole entity graph and map it — project straight
to a DTO:

```java
public record OrderSummary(Long id, String sku, String customerName) {}

@Query("""
       select new com.example.OrderSummary(o.id, o.sku, o.customer.name)
       from Order o where o.status = :status
       """)
List<OrderSummary> summariesByStatus(OrderStatus status);
```

Or an interface projection (Spring builds the proxy):

```java
interface OrderSummary { Long getId(); String getSku(); }
List<OrderSummary> findByStatus(OrderStatus status);
```

A projection loads exactly the columns named — no lazy associations to trip over, less data on the
wire, and it cannot leak an entity.

## Finding N+1 before production

Turn on `spring.jpa.properties.hibernate.generate_statistics: true` in the test profile and assert the
query count in a `@DataJpaTest` (see `spring-testing`). A path that N+1s shows up as 101 statements
where you expected 2 — a failing assertion, not a production incident.
