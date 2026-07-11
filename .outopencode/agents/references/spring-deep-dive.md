# Spring Boot — deep dive

Baseline: Spring Boot 4.1, Spring Framework 7, Java 25. Read this when the baseline rules aren't
enough — it's the "why" and the edge cases behind the five core skills: REST API, DI/config,
data/JPA, security, testing.

## 1. REST API — problem details, versioning, thin controllers

**Controller does four things**: bind, validate, delegate, map. A business rule inside a
controller method is a rule in the wrong layer. Request/response types are `record`s — never
JPA entities — because a lazy proxy that reaches Jackson either throws `LazyInitializationException`
or triggers surprise N+1 selects. `@Valid` on every `@RequestBody`; `@Validated` + method-level
constraints on path/query params (throws `ConstraintViolationException`, handle it too).

**Errors are `ProblemDetail` (RFC 9457), from one place.** Boot 4 enables
`spring.mvc.problemdetails.enabled` by default, so its own MVC exceptions (404/405/415) already
render as `application/problem+json`. Your domain exceptions need one `@RestControllerAdvice`
extending `ResponseEntityExceptionHandler`:

```java
@RestControllerAdvice
class ApiExceptionHandler extends ResponseEntityExceptionHandler {
    @ExceptionHandler(OrderNotFoundException.class)
    ProblemDetail handleNotFound(OrderNotFoundException ex) {
        ProblemDetail p = ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, ex.getMessage());
        p.setType(URI.create("https://api.example.com/problems/order-not-found"));
        p.setTitle("Order not found");
        p.setProperty("orderId", ex.orderId());   // RFC 9457 extension member
        return p;
    }
}
```

`type` is the stable contract clients branch on — never leave it `about:blank` for a
domain-specific failure. `detail` is prose and may change; `type` may not. Override
`handleMethodArgumentNotValid` to attach field errors as an `errors` extension array so 400s are
uniform across every endpoint. Never: leak stack traces into `detail`, return 200 with an
`{"error": ...}` body, or catch-and-rethrow as bare `RuntimeException` (loses the status mapping).

**Versioning is a Spring Framework 7 built-in**, not a forked `/v2/` controller tree:

```java
@Override
public void configureApiVersioning(ApiVersionConfigurer configurer) {
    configurer.useRequestHeader("X-API-Version")   // or usePathSegment/useQueryParam/useMediaTypeParameter
              .addSupportedVersions("1.0", "1.1")
              .setDefaultVersion("1.0");
}
```

Declare `version` only on mappings whose contract actually changed — most stay unversioned.
Unsupported version → 400 `InvalidApiVersionException`; deprecate with
`StandardApiVersionDeprecationHandler`, which emits `Deprecation`/`Sunset`/`Link` headers instead
of a hard break. Pair with springdoc-openapi for the `/v3/api-docs` document — it derives schema
constraints from your DTOs' Bean Validation annotations, so accurate DTOs are an accurate spec for
free; diff the generated spec in review to catch accidental breaking changes.

**Page every collection.** `Page<Dto>` in, `Pageable` out — an unbounded `List` is a full-table
scan waiting for the table to grow.

## 2. DI & configuration — constructor injection, typed config, real secrets

**Constructor injection, `private final` fields, no `@Autowired`.** A single constructor is all
Spring needs. The real payoff isn't style — it's that the parameter list is the class's honest
dependency count in public view. When it gets uncomfortable (6+ params), that discomfort is the
signal to split the class; `@Autowired` on a field just muffles the signal, and worse, makes the
class unconstructable in a plain unit test (forces `@SpringBootTest` or reflection).

**`@ConfigurationProperties` records, not `@Value` sprawl.** Fifteen `@Value("${...}")` strings
across five classes means fifteen places a key typo fails silently at runtime. One typed record
validates the whole group at startup — Bean Validation annotations on record components work here
too (`@NotBlank`, `@Positive`), so a bad value refuses to start rather than running degraded:

```java
@ConfigurationProperties("app.retry")
@Validated
record RetryProperties(@Positive int maxAttempts, Duration backoff) {}
```

Enable with `@EnableConfigurationProperties` or component-scan registration; inject the record
like any other bean.

**Secrets never live in a committed `application.yml`.** Reference `${DB_PASSWORD}` and let the
environment or a secret manager supply the literal — a password in git is compromised the moment
it's pushed, and rotation becomes a code change instead of an operational one. Property precedence
(env vars > command-line args > profile-specific file > base file) is what lets the same jar run
unmodified across dev/stage/prod; profiles select *which* file, never which secret.

**Bean vs `@Component`:** `@Component` for your own classes, `@Bean` inside `@Configuration` for
third-party types you don't own or that need constructor arguments Spring can't autowire alone.
Circular dependency between two constructor-injected beans is a design smell, not a puzzle to
solve with `@Lazy` — it usually means the two responsibilities should merge or a third collaborator
should mediate.

## 3. Data/JPA — lazy by default, DTOs out, transactions on the service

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

## 4. Security — one filter chain, deny by default, map claims correctly

**One `SecurityFilterChain` bean, lambda DSL.** `WebSecurityConfigurerAdapter` was removed in
Spring Security 6 — there is no other configuration surface. Order matters inside it: the first
matching authorization rule wins, so whitelist narrow public paths *before* the closing
`.anyRequest().authenticated()`. A `permitAll()` placed after it never fires; a `/**` permit
placed before it opens the whole app.

**Stateless resource server for a token API:**

```yaml
spring.security.oauth2.resourceserver.jwt.issuer-uri: https://auth.example.com/realms/app
```
```java
.oauth2ResourceServer(oauth2 -> oauth2.jwt(Customizer.withDefaults()))
.csrf(CsrfConfigurer::disable)   // correct because there is no session cookie to protect
```

`issuer-uri` fetches signing keys from the discovery document and validates signature, `exp`,
`iss` automatically — never hand-verify. Disable CSRF *because the app is stateless*, not to make
a 403 disappear on a session-cookie app, where disabling it reopens cross-site request forgery.

**Claim-to-authority mapping is the most common silent misconfiguration.** By default each JWT
scope becomes `SCOPE_<scope>`; `hasRole('ADMIN')` checks for `ROLE_ADMIN`, which most identity
providers don't emit without a converter:

```java
@Bean
JwtAuthenticationConverter jwtAuthConverter() {
    var authorities = new JwtGrantedAuthoritiesConverter();
    authorities.setAuthorityPrefix("ROLE_");
    authorities.setAuthoritiesClaimName("roles");     // wherever your IdP puts them
    var converter = new JwtAuthenticationConverter();
    converter.setJwtGrantedAuthoritiesConverter(authorities);
    return converter;
}
```

Decide once — scope-based (`hasAuthority('SCOPE_orders:write')`) or role-based (`hasRole('ADMIN')`)
— and stay consistent; mixing them silently over-grants or over-denies.

**Method security backstops URL rules.** `@EnableMethodSecurity` + `@PreAuthorize("hasRole('ADMIN')")`
for authorization logic a URL matcher can't express (ownership checks, `#id == principal.id`).

**Rounding out the perimeter**: `PasswordEncoder` (BCrypt/Argon2) for any stored credential, never
reversible encryption; explicit CORS allow-list (never `*` with credentials); standard security
headers (`Strict-Transport-Security`, `X-Content-Type-Options: nosniff`,
`X-Frame-Options: DENY`); rate limiting on public/auth endpoints (e.g. Bucket4j filter) since
Spring Security has no built-in throttling.

## 5. Testing — narrowest slice, real database, behavior over mocks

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
