# Entity mapping

Source: Spring Data JPA reference (docs.spring.io/spring-data/jpa/reference), Hibernate ORM 7 user
guide, Jakarta Persistence 3.2 (Jakarta EE 11).

## The entity shape

```java
@Entity
@Table(name = "orders")
class Order {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String sku;

    @ManyToOne(fetch = FetchType.LAZY)          // override the EAGER default
    @JoinColumn(name = "customer_id")
    private Customer customer;

    @Enumerated(EnumType.STRING)                // never ORDINAL
    private OrderStatus status;

    protected Order() { }                        // JPA needs a no-arg constructor
    // real constructor(s), getters; setters only where mutation is genuine
}
```

Entities are **not** records — JPA requires a no-arg constructor and mutable managed state, which
records forbid. Records are for DTOs (`spring-rest-api`), not entities.

## Fetch types

- `@ManyToOne` and `@OneToOne` default to **`EAGER`** — the single most common source of accidental
  joins and N+1. Set `fetch = FetchType.LAZY` on every one.
- `@OneToMany` and `@ManyToMany` default to `LAZY` — leave them lazy.
- Never make an association eager to "fix" a `LazyInitializationException`. That trades one bug (missing
  data) for another (loading unneeded data on every query). Fetch per use case instead — see
  `n-plus-one.md`.

## IDs and `equals` / `hashCode`

- Use a database-generated surrogate key (`IDENTITY` or a `SEQUENCE`). Do not use a business field as
  the `@Id`.
- **`equals`/`hashCode` are a trap on entities.** A generated `id` is null until the entity is
  persisted, so an `id`-based `equals` breaks for transient entities added to a `HashSet`. Options, in
  order of preference:
  - Rely on JPA identity (do not override `equals`/`hashCode`) unless you put entities in sets.
  - If you must: base `hashCode` on a **constant** (or a natural business key that never changes), and
    `equals` on the `id` with a null-safe guard. Never base `hashCode` on the generated `id`.
- Enums map with `@Enumerated(EnumType.STRING)`. `ORDINAL` (the default) reorders silently the day
  someone inserts a new constant in the middle.

## Auditing and optimistic locking

- Timestamps: `@CreatedDate` / `@LastModifiedDate` with `@EnableJpaAuditing` and
  `@EntityListeners(AuditingEntityListener.class)`. Do not set them by hand.
- Concurrent updates: add a `@Version` field. Hibernate then detects a lost update and throws
  `OptimisticLockException` instead of silently overwriting.

## Repositories

```java
interface OrderRepository extends JpaRepository<Order, Long> {

    // derived query — fine for simple lookups
    Optional<Order> findBySku(String sku);

    // explicit JPQL when a derived name would be unreadable or you need a fetch join
    @Query("select o from Order o join fetch o.customer where o.status = :status")
    List<Order> findByStatusWithCustomer(OrderStatus status);
}
```

Keep derived-query method names short. Once a name encodes three conditions and an ordering, write
`@Query` — the JPQL is more readable than `findByStatusAndCustomerActiveTrueOrderByCreatedAtDesc`.
