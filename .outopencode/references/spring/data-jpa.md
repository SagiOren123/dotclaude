# Data/JPA — lazy by default, DTOs out, transactions on the service

Part of the Spring Boot deep dive. Siblings: `rest-api.md`, `di-configuration.md`, `security.md`, `testing.md`.

**Every association is `LAZY`, explicitly.** `@ManyToOne`/`@OneToOne` default to `EAGER` in JPA —
override both. `@OneToMany`/`@ManyToMany` are already lazy; don't fight it. An eager `@ManyToOne`
silently joins or extra-selects the parent on *every* load of the child, including queries that
never touch it.

**Fetch what the use case needs, on the query — not on the mapping.** A fetch join or
`@EntityGraph` solves N+1 for the one path that needs the association; making the entity mapping
eager "fixes" it everywhere at the cost of loading the world on every unrelated query:

```java
@Query("select o from Order o join fetch o.customer where o.status = :status")
List<Order> findByStatusWithCustomer(@Param("status") OrderStatus status);
```

Classic failure: load 100 orders, loop and call `order.getCustomer()` → 1 + 100 selects. Confirm
the fix with `hibernate.generate_statistics: true` and assert `getPrepareStatementCount()` in a
`@DataJpaTest` so a regression to N+1 fails the build, not a production dashboard.

**`@Transactional` sits on the service method, never the repository or controller.** Reads are
`readOnly = true`. Watch the self-invocation trap: calling a `@Transactional` method from another
method on the *same* bean bypasses the proxy — the annotation is silently ignored. Split the call
across beans if you need the boundary.

**Map to a DTO record inside the transaction, before it returns.** The persistence context closes
at the service boundary; any lazy field a controller or Jackson touches afterward either throws or
triggers more selects. No entity type should ever appear in a controller method signature.

**Connection pooling**: HikariCP is Boot's default — size the pool to actual concurrent DB
capacity (`spring.datasource.hikari.maximum-pool-size`), not thread count; an oversized pool
starves the database, an undersized one queues requests silently.
