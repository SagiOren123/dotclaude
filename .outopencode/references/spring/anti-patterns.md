# Anti-patterns: spring

Worked wrong-code → why it breaks → right-code examples for the Spring Boot deep dive. One
section per sibling reference (`rest-api.md`, `di-configuration.md`, `data-jpa.md`, `security.md`,
`testing.md`). Each example reads as working Spring and passes a naive test — that's the point.

## REST API

### Returning the entity

```java
@GetMapping("/{id}")
Order get(@PathVariable long id) {          // Order is a @Entity
    return repository.findById(id).orElseThrow();
}
```

Two failures at once. Jackson serializes lazy associations: either it triggers N+1 selects, or it
throws `LazyInitializationException` because the session closed at the service boundary. And every
column you add to the entity later silently joins the public API. Return a DTO `record`, mapped inside
the transaction.

### `try`/`catch` in the controller

```java
@GetMapping("/{id}")
ResponseEntity<?> get(@PathVariable long id) {
    try {
        return ResponseEntity.ok(service.findById(id));
    } catch (Exception e) {
        return ResponseEntity.status(500).body(e.getMessage());   // leaks, and inconsistent
    }
}
```

The next endpoint catches differently, so the same failure returns two shapes. And `e.getMessage()`
leaks internals to the client. Throw; let the one advice produce a `ProblemDetail`.

### Unbounded collection

```java
@GetMapping
List<Order> all() { return repository.findAll(); }   // fine at 10 rows, a incident at 10M
```

`findAll()` with no limit is a full table load into memory. Accept `Pageable`, return `Page`.

### `@Valid` forgotten

```java
@PostMapping
OrderDto create(@RequestBody CreateOrderRequest request) { ... }   // no @Valid → no validation
```

Without `@Valid`, the constraints on the record are inert and malformed input reaches the service. The
annotation compiles and the endpoint works for valid input, so it passes a happy-path test. Add
`@Valid`; add a test that posts `{}` and expects 400.

### A refused operation returning 200

```java
// The status code lies: business rule violated, but the response says success
@PostMapping
ResponseEntity<OrderDto> create(@Valid @RequestBody CreateOrderRequest req) {
    if (!inStock(req)) return ResponseEntity.ok(null);   // 200 with a null body
    ...
}
```

A refused operation is not a 200. Throw a domain exception mapped to `409`/`422`; the advice renders
the `ProblemDetail`. The status code is part of the contract.

### `ProblemDetail` with `about:blank` type

```java
ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, "duplicate SKU");   // type defaults to about:blank
```

Clients cannot branch on the human-readable `detail` string — it is prose and will be reworded. Set a
stable `type` URI per failure kind; that URI is the contract.

### `@RestControllerAdvice` that swallows everything

```java
@ExceptionHandler(Exception.class)
ProblemDetail handleAll(Exception ex) {
    return ProblemDetail.forStatusAndDetail(HttpStatus.INTERNAL_SERVER_ERROR, ex.getMessage());
}
```

A catch-all `Exception` handler turns a validation 400 and a not-found 404 into a 500, and leaks
`ex.getMessage()`. Handle specific exceptions with specific statuses; keep a catch-all only as a
last resort that logs server-side and returns a generic, safe 500.

## DI & configuration

### Field injection

```java
@Service
class OrderService {
    @Autowired private OrderRepository repository;   // invisible dependency, cannot be final
}
```

You cannot write `new OrderService(mockRepo)` — the field is set by reflection, so a unit test is
forced into `@SpringBootTest` or `ReflectionTestUtils`. The dependency count is also hidden: a class
can accrue ten `@Autowired` fields and still look small. Constructor-inject, keep the field `final`.

### `@Value` scattered across the codebase

```java
@Value("${app.retry.max-attempts}") private int maxAttempts;   // here…
@Value("${app.retry.backoff}")      private String backoff;    // …and in four other classes
```

A typo in the key fails at runtime, not at startup, and only when that field is first read. The
`backoff` is a `String` you must parse by hand. Bind the group to a `@ConfigurationProperties` record;
one `@Validated` type checks every value when the context builds.

### `@Value` with no default that silently binds a wrong value

```java
@Value("${feature.flag}") private boolean flag;   // absent property → startup fails, or worse, binds false
```

Relying on a property's absence to mean `false` is a trap the day someone renames the key. Make intent
explicit with a typed, validated properties record and a real default, or `@Value("${feature.flag:false}")`.

### Injecting `ApplicationContext` to fetch a bean

```java
class OrderService {
    @Autowired ApplicationContext ctx;
    void run() { ctx.getBean(PricingClient.class).price(...); }   // service locator anti-pattern
}
```

This is manual service location: it hides the real dependency from the constructor and from tests.
Inject `PricingClient` directly.

### Secret in `application.yml`

```yaml
spring:
  datasource:
    password: hunter2          # committed, therefore compromised, and rotation is a code change
```

The moment this is pushed, the credential is in git history forever. Use `${DB_PASSWORD}` and supply
the value from the environment.

### `if (profile.equals("prod"))` in code

```java
if (environment.acceptsProfiles(Profiles.of("prod"))) {
    sender = new RealEmailSender();
} else {
    sender = new NoOpEmailSender();
}
```

Environment branching in code is untestable and drifts from the actual profile config. Declare two
beans, each `@Profile`-scoped, and inject the interface.

### Circular dependency papered over with `@Lazy`

```java
class A { A(@Lazy B b) { ... } }
class B { B(A a) { ... } }
```

`@Lazy` makes the cycle start, but the design is still wrong: two beans that each need the other are
usually one responsibility split badly, or they share a third thing. Extract that third bean; do not
hide the cycle behind a proxy.

## Data/JPA

### `@ManyToOne` left EAGER

```java
@ManyToOne                          // defaults to EAGER
private Customer customer;
```

Every query that loads an `Order` now also loads its `Customer`, even a report that never reads the
customer. Multiply across associations and a single `findAll` drags half the schema into memory. Set
`fetch = FetchType.LAZY` on every `@ManyToOne` and `@OneToOne`.

### N+1 by lazy iteration

```java
orders.forEach(o -> total = total.add(o.getCustomer().discount()));   // 1 + N selects
```

Correct-looking loop, 101 queries for 100 orders. Fetch-join the association in the query
(`join fetch o.customer`) or add an `@EntityGraph`. Do not make the field eager.

### Returning the entity from a service

```java
@Transactional(readOnly = true)
public Order get(long id) { return repo.findById(id).orElseThrow(); }
```

The session closes on return. When the controller or Jackson touches a lazy field,
`LazyInitializationException` — or a fresh N+1 if an `OpenSessionInView` filter is masking it (turn
that off). Return a DTO mapped inside the method.

### `hashCode` on a generated id

```java
@Override public int hashCode() { return Objects.hash(id); }   // id is null until persisted
```

Add a transient entity to a `HashSet`, persist it, and its `hashCode` changes — the set can no longer
find it. Base `hashCode` on a constant or an immutable natural key; never on the generated `id`.

### `@Enumerated` default (ORDINAL)

```java
@Enumerated                         // defaults to ORDINAL — stores 0,1,2…
private OrderStatus status;
```

Insert a new constant anywhere but the end of the enum and every stored row now means a different
status. Always `@Enumerated(EnumType.STRING)`.

### `join fetch` a collection with `Pageable`

```java
@Query("select o from Order o join fetch o.items")
Page<Order> findAll(Pageable pageable);   // HHH000104: paging in memory
```

Hibernate cannot push `limit` into SQL alongside a collection fetch, so it loads the whole table and
paginates in memory. Page the root IDs first, then load collections for the page — or use `@BatchSize`.

### `@Transactional` via self-invocation

```java
public void process(long id) { doWork(id); }     // internal call
@Transactional void doWork(long id) { ... }       // annotation does nothing here
```

The proxy is bypassed on a same-bean call, so `doWork` runs with no transaction and no rollback. Move
the annotation to the entry point, or extract `doWork` into another bean.

### Checked exception that silently commits

```java
@Transactional
public void importFile(Path p) throws IOException {   // IOException does NOT roll back by default
    repo.save(parse(p));
    write(p);                                          // throws IOException after the save
}
```

The save commits even though the method threw. Spring rolls back on unchecked exceptions only. Add
`@Transactional(rollbackFor = IOException.class)`, or throw an unchecked exception.

## Security

### `permitAll()` after `anyRequest()`

```java
.authorizeHttpRequests(auth -> auth
    .anyRequest().authenticated()
    .requestMatchers("/public/**").permitAll());   // unreachable — anyRequest already matched
```

The first matching rule wins, so `/public/**` is secured and the `permitAll()` never fires. Worse is
the inverse — a broad `permitAll()` first that swallows paths you meant to protect. Order narrow
permits first, `anyRequest().authenticated()` last.

### Ending on `permitAll()`

```java
.anyRequest().permitAll();     // every unlisted endpoint is open
```

This is fail-open: any endpoint you forget to list is public, and a new controller added next quarter
is public by default. End on `authenticated()` or `denyAll()`.

### CSRF disabled on a cookie app

```java
http.csrf(csrf -> csrf.disable());   // in a form-login, session-cookie application
```

Correct for a stateless token API; a hole in a session app — it reopens cross-site request forgery,
because the browser auto-sends the session cookie. Disable CSRF only when there is no cookie to protect.

### Comparing passwords by re-encoding

```java
if (storedHash.equals(encoder.encode(rawPassword))) { ... }   // wrong, and often always false
```

bcrypt/argon2 embed a random salt, so `encode` returns a different string every call — this comparison
usually fails even for the right password, and tempts someone to "fix" it by storing plaintext. Use
`encoder.matches(rawPassword, storedHash)`.

### `hasRole('SCOPE_read')` / `hasAuthority('ADMIN')`

```java
.requestMatchers("/reports/**").hasRole("SCOPE_read")     // checks ROLE_SCOPE_read — never granted
.requestMatchers("/admin/**").hasAuthority("ADMIN")       // checks ADMIN, but the authority is ROLE_ADMIN
```

`hasRole('X')` checks authority `ROLE_X`; `hasAuthority('X')` checks exactly `X`. A JWT scope becomes
`SCOPE_read`, a role becomes `ROLE_ADMIN`. Mixing them silently denies (or, with the wrong mapping,
grants). Pick role- or scope-based and map claims to match.

### Accepting a token without validation

```java
String subject = JWT.decode(bearer).getSubject();   // decoded, not verified
```

Decoding a JWT is not validating it — anyone can forge one. Configure the resource server with an
`issuer-uri` (or introspection) so Spring verifies signature and expiry. Never trust a hand-decoded
token.

### `@PostAuthorize` gating a side effect

```java
@PostAuthorize("returnObject.ownerId == authentication.name")
public DocumentDto deleteAndReturn(long id) { repo.deleteById(id); return dto; }   // already deleted
```

`@PostAuthorize` runs after the method — the delete already happened before the check denied the
caller. Use `@PreAuthorize` for anything with an effect.

### Reading `SecurityContextHolder` in a service

```java
String user = SecurityContextHolder.getContext().getAuthentication().getName();
```

Ties the service to a thread-local, makes it painful to unit-test, and breaks under async/virtual-thread
execution if the context is not propagated. Pass the principal in, or inject `@AuthenticationPrincipal`
at the controller and hand the service what it needs.

## Testing

### `@SpringBootTest` for a controller test

```java
@SpringBootTest
@AutoConfigureMockMvc
class OrderControllerTest { ... }        // full context: 5–30s, and a repository bug fails this test
```

Loading the whole application to test one controller is slow and blurs where a failure lives. Use
`@WebMvcTest(OrderController.class)` and mock the service.

### `@WithMockUser(roles = "ROLE_ADMIN")`

```java
@WithMockUser(roles = "ROLE_ADMIN")      // becomes authority ROLE_ROLE_ADMIN
void adminOnly() { ... }                 // never matches hasRole("ADMIN") → 403
```

`@WithMockUser` adds the `ROLE_` prefix itself. The test 403s, and the tempting "fix" is to weaken the
security rule. Write `roles = "ADMIN"`.

### `@DataJpaTest` that reads from the L1 cache

```java
repo.save(new Order(...));
assertThat(repo.findByStatus(PENDING)).hasSize(1);   // returns the cached instance; the query never ran
```

Without `em.flush()` + `em.clear()`, the read is served from the first-level cache and the query under
test is never sent to the database. Worse, on default H2 the query never runs against the real engine
at all. Flush, clear, and use Testcontainers.

### `@Transactional` on an integration test hides lazy-loading bugs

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

### Verifying every interaction

```java
then(repo).should().findById(1L);
then(mapper).should().toDto(any());
then(logger).should().debug(anyString());   // couples the test to how, not what
```

Asserting each internal call turns a refactor into a test failure even when behavior is unchanged.
Assert the outcome (the returned DTO, the persisted row); verify a call only when the call is the point
(an email was sent, a payment was charged).

### `isEqualTo` on `BigDecimal`

```java
assertThat(order.total()).isEqualTo(new BigDecimal("9.99"));   // fails if the value is 9.990
```

`BigDecimal.equals` is scale-sensitive: `9.99` ≠ `9.990`. Money math routinely changes scale. Use
`isEqualByComparingTo("9.99")`.

### A mock set that forks the context cache

```java
@WebMvcTest(A.class) class ATest { @MockitoBean X x; }
@WebMvcTest(B.class) class BTest { @MockitoBean X x; @MockitoBean Y y; }   // different set → 2nd context
```

Every distinct `@MockitoBean` combination is a separate cached context. A large suite with ad-hoc mock
sets blows past the 32-context cache and thrashes. Standardize the mocks controllers share.

### `@DirtiesContext` to fix flakiness

```java
@DirtiesContext                            // "the test is flaky, rebuild everything"
class FlakyTest { ... }
```

Rebuilding the context per class is a heavy hammer that hides a real problem — usually shared mutable
state the test should not depend on. Fix the state leak; keep `@DirtiesContext` for the rare test that
genuinely corrupts the context.
