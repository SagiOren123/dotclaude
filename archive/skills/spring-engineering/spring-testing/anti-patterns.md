# Anti-patterns

Each is a green test that tests the wrong thing, or a slow one that tests the right thing badly.

## `@SpringBootTest` for a controller test

```java
@SpringBootTest
@AutoConfigureMockMvc
class OrderControllerTest { ... }        // full context: 5–30s, and a repository bug fails this test
```

Loading the whole application to test one controller is slow and blurs where a failure lives. Use
`@WebMvcTest(OrderController.class)` and mock the service.

## `@WithMockUser(roles = "ROLE_ADMIN")`

```java
@WithMockUser(roles = "ROLE_ADMIN")      // becomes authority ROLE_ROLE_ADMIN
void adminOnly() { ... }                 // never matches hasRole("ADMIN") → 403
```

`@WithMockUser` adds the `ROLE_` prefix itself. The test 403s, and the tempting "fix" is to weaken the
security rule. Write `roles = "ADMIN"`.

## `@DataJpaTest` that reads from the L1 cache

```java
repo.save(new Order(...));
assertThat(repo.findByStatus(PENDING)).hasSize(1);   // returns the cached instance; the query never ran
```

Without `em.flush()` + `em.clear()`, the read is served from the first-level cache and the query under
test is never sent to the database. Worse, on default H2 the query never runs against the real engine
at all. Flush, clear, and use Testcontainers.

## `@Transactional` on an integration test hides lazy-loading bugs

```java
@SpringBootTest
@Transactional                            // keeps one session open for the whole test
class OrderFlowTest {
    @Test void ships() {
        Order o = service.create(...);
        assertThat(o.getItems()).hasSize(2);   // lazy load works HERE, throws in production
    }
}
```

The test's open session lets a lazy collection load; the same code in production (session closed at the
service boundary) throws `LazyInitializationException`. Do not wrap service-boundary tests in
`@Transactional`; let them commit and clean up explicitly.

## Verifying every interaction

```java
then(repo).should().findById(1L);
then(mapper).should().toDto(any());
then(logger).should().debug(anyString());   // couples the test to how, not what
```

Asserting each internal call turns a refactor into a test failure even when behavior is unchanged.
Assert the outcome (the returned DTO, the persisted row); verify a call only when the call is the point
(an email was sent, a payment was charged).

## `isEqualTo` on `BigDecimal`

```java
assertThat(order.total()).isEqualTo(new BigDecimal("9.99"));   // fails if the value is 9.990
```

`BigDecimal.equals` is scale-sensitive: `9.99` ≠ `9.990`. Money math routinely changes scale. Use
`isEqualByComparingTo("9.99")`.

## A mock set that forks the context cache

```java
@WebMvcTest(A.class) class ATest { @MockitoBean X x; }
@WebMvcTest(B.class) class BTest { @MockitoBean X x; @MockitoBean Y y; }   // different set → 2nd context
```

Every distinct `@MockitoBean` combination is a separate cached context. A large suite with ad-hoc mock
sets blows past the 32-context cache and thrashes. Standardize the mocks controllers share.

## `@DirtiesContext` to fix flakiness

```java
@DirtiesContext                            // "the test is flaky, rebuild everything"
class FlakyTest { ... }
```

Rebuilding the context per class is a heavy hammer that hides a real problem — usually shared mutable
state the test should not depend on. Fix the state leak; keep `@DirtiesContext` for the rare test that
genuinely corrupts the context.
