# Testing — narrowest slice, real database, behavior over mocks

Part of the Spring Boot deep dive. Siblings: `rest-api.md`, `di-configuration.md`, `data-jpa.md`, `security.md`.

**Boot 4 split slice annotations out of `spring-boot-starter-test`** into per-module test
starters — missing one gives `cannot find symbol` with no hint that a dependency is absent:

| Slice | Test starter |
|---|---|
| `@WebMvcTest` | `spring-boot-starter-webmvc-test` |
| `@DataJpaTest` | `spring-boot-starter-data-jpa-test` |
| `@WithMockUser` / security filters | `spring-boot-starter-security-test` |

**Pick the narrowest slice that covers the objective**: `@WebMvcTest` for a controller,
`@DataJpaTest` for a repository, `@JsonTest` for serialization; escalate to `@SpringBootTest` only
for genuine cross-layer integration. A full-context test runs 5–30s versus 1–3s for a slice, and it
hides which layer actually failed.

**`@MockitoBean`, not `@MockBean`** — the latter was removed in Boot 4. Stub with BDDMockito
(`given(...).willReturn(...)`), assert with AssertJ, capture with `ArgumentCaptor` when the call
itself is the behavior under test.

**`@WithMockUser(roles = "ADMIN")` — not `"ROLE_ADMIN"`.** `@WithMockUser` prepends `ROLE_` itself;
passing the prefixed value produces `ROLE_ROLE_ADMIN`, which never matches `hasRole("ADMIN")`. The
test 403s, and the common wrong fix is loosening the production rule instead of the test.

**A real database via Testcontainers, not H2.** H2 lacks PostgreSQL's `jsonb`, array types, window
functions, and exact DDL/sequence behavior — a query that passes against H2 can fail in
production, silently defeating the test that exists to catch it:

```java
@DataJpaTest
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@Testcontainers
class OrderRepositoryTest {
    @Container @ServiceConnection
    // Pin the tag your production engine actually runs - the point of Testcontainers
    // is testing against that, not against whatever is newest.
    static PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:17");
    @Autowired TestEntityManager em;
    @Autowired OrderRepository orders;
}
```

`@ServiceConnection` (Boot 3.1+) wires the JDBC URL/credentials automatically — no
`@DynamicPropertySource` boilerplate. Inside a query test, `em.flush(); em.clear();` before
asserting — otherwise a read returns the first-level cache and the query under test never runs.

**Don't wrap a service-boundary integration test in `@Transactional`.** It's correct for isolated
`@DataJpaTest` query tests, but on a full integration test it keeps one session open for the whole
test: lazy loading that would throw in production silently works, the rollback can skip the `AUTO`
flush (hiding constraint violations), and multiple service transactions collapse into one, hiding
multi-transaction bugs. Let it commit like production; clean up in `@BeforeEach`/`@AfterEach`.

**Done means**: the test fails for the right reason (red on behavior change, green through
refactors), every test sits on its narrowest slice, no `@MockBean`/`@SpyBean` remains, and every
SQL-touching test runs against the production engine.
