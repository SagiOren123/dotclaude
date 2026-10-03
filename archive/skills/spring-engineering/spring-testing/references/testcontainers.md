# A real database: @DataJpaTest and Testcontainers

Source: Spring Boot testing reference; Testcontainers docs; Vlad Mihalcea. Adapted from the Apache-2.0
`spring-ai-community/spring-testing-skills` (see package `NOTICE`).

## H2 is not your production database

`@DataJpaTest` replaces the datasource with in-memory H2 by default. H2 does not have PostgreSQL's
`jsonb`, array types, window functions, advisory locks, or its exact sequence/DDL behavior. A native
query or a Flyway migration that H2 accepts can fail on PostgreSQL — and the test that was supposed to
catch it passed. Test against the engine you run in production.

## `@ServiceConnection` wires the container automatically

```java
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

@DataJpaTest
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)   // don't swap in H2
@Testcontainers
class OrderRepositoryTest {

    @Container
    @ServiceConnection                                     // Boot reads jdbc url/user/pass from here
    static PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:17");

    @Autowired TestEntityManager em;
    @Autowired OrderRepository orders;
}
```

`@ServiceConnection` (Boot 3.1+) replaces the old `@DynamicPropertySource` boilerplate — no manual
`spring.datasource.url` wiring. The `static` container is shared across the class's tests.

## The flush + clear pattern

`@DataJpaTest` runs each test in a transaction with a live `EntityManager`, so a persisted entity sits
in the first-level cache. Read it back without flushing and clearing and you test the cache, not the
query:

```java
@Test
void findByStatus_returnsMatching() {
    Customer c = em.persist(new Customer("a@x.com"));
    em.persist(new Order(c, OrderStatus.PENDING));
    em.flush();     // send the SQL
    em.clear();     // evict the L1 cache — force the repository read to hit the database

    assertThat(orders.findByStatus(OrderStatus.PENDING)).hasSize(1);
}
```

Without `flush()`, the INSERT may never reach the DB. Without `clear()`, `findByStatus` returns the
cached instance and the query is never exercised.

## The `@Transactional`-in-tests trap

`@DataJpaTest` is transactional and rolls back — convenient for isolated query tests. But putting
`@Transactional` on a **full integration test** keeps one session open for the whole test, which:

- makes lazy loading work in the test that would throw `LazyInitializationException` in production;
- may never flush (the rollback skips `AUTO` flush), hiding constraint and unique-index violations;
- auto-dirty-checks entities you never called `save()` on, persisting changes production would not;
- merges the service's multiple transactions into one, hiding multi-transaction bugs.

So: `@DataJpaTest` for isolated queries (with explicit `flush()`), but do **not** wrap a
service-boundary integration test in `@Transactional`. Let it commit like production, and clean up in
`@BeforeEach`/`@AfterEach` or with a fresh container.

## Catching N+1 in a test

With `spring.jpa.properties.hibernate.generate_statistics: true`, assert the statement count so a
regression to N+1 fails the build:

```java
Statistics stats = em.getEntityManager().getEntityManagerFactory()
        .unwrap(SessionFactory.class).getStatistics();
stats.clear();
List<OrderDto> result = orderService.listWithCustomer(OrderStatus.PENDING);
assertThat(stats.getPrepareStatementCount()).isEqualTo(1);   // a fetch join, not 1 + N
```

See `spring-data-jpa`'s `n-plus-one.md` for the production-side fix.
