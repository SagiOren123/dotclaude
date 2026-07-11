# Checklist: spring

Run-before-done checklists for the Spring Boot deep dive. One section per sibling reference
(`rest-api.md`, `di-configuration.md`, `data-jpa.md`, `security.md`, `testing.md`) — check the
relevant section(s) before calling the corresponding work done.

## REST API

### Controller

- [ ] `@RestController`, one constructor, dependencies `private final` — no `@Autowired` on fields
- [ ] No business logic in the controller; it binds, validates, delegates, maps
- [ ] No `try`/`catch` — failures throw and reach the `@RestControllerAdvice`
- [ ] Returns a DTO `record`, never a JPA entity
- [ ] Fixed status → `@ResponseStatus`; computed status or headers → `ResponseEntity`
- [ ] `POST` that creates returns `201` with a `Location` header

### Validation

- [ ] `@Valid` on every `@RequestBody`
- [ ] Constraints on the record components (`@NotBlank`, `@Positive`, `@Email`, `@Size`)
- [ ] Nested objects cascade with `@Valid` on the field
- [ ] Path/query constraints use `@Validated` on the class

### Errors

- [ ] Exactly one `@RestControllerAdvice`, extending `ResponseEntityExceptionHandler`
- [ ] Every failure returns `application/problem+json` (`ProblemDetail`)
- [ ] Each problem `type` is a stable URI, not `about:blank`
- [ ] Validation failures include the field errors as an extension member
- [ ] No stack trace, internal message, or secret in `detail`
- [ ] No 200-with-error-body; the status code carries the outcome

### Collections & versioning

- [ ] Collection endpoints accept `Pageable` and return `Page`/`Slice`
- [ ] Max page size is capped (`spring.data.web.pageable.max-page-size`)
- [ ] Versioning uses the built-in strategy (`version=` on mappings), not forked controllers
- [ ] Deprecated versions emit `Deprecation`/`Sunset`/`Link`, they don't break

### Docs

- [ ] springdoc present if a spec is required; DTOs and constraints carry the schema
- [ ] The generated OpenAPI is diffable in review

## DI & configuration

### Injection

- [ ] Every dependency is a constructor parameter
- [ ] Fields holding dependencies are `private final`
- [ ] No `@Autowired` on any field or setter
- [ ] Single-constructor classes omit `@Autowired`
- [ ] `ApplicationContext` / `BeanFactory` not injected to look beans up by hand
- [ ] Multiple candidates disambiguated with `@Qualifier` (preferred) or one `@Primary`
- [ ] Own classes use stereotypes (`@Service`/`@Repository`); library types use `@Bean` methods
- [ ] No circular dependency — extract a third bean instead of `@Lazy`/field injection

### Configuration

- [ ] Related settings bound to a `@ConfigurationProperties` record, not loose `@Value`s
- [ ] Binding enabled once (`@ConfigurationPropertiesScan` or `@EnableConfigurationProperties`)
- [ ] `@Validated` + Jakarta constraints on the record — bad values fail at startup
- [ ] Typed values use `Duration`/`DataSize`/enums, not hand-parsed `String`s
- [ ] `@Value` reserved for one-off, un-grouped values only

### Profiles & secrets

- [ ] Environment differences live in `application-<profile>.yml`, not in `if` statements
- [ ] Environment-only beans annotated `@Profile`
- [ ] No secret literal in any tracked file (`application*.yml`, comments included)
- [ ] Secrets referenced as `${ENV_VAR}`, supplied by the environment / secret manager
- [ ] A missing required secret stops startup rather than defaulting

## Data/JPA

### Mapping

- [ ] Entities are classes with a `protected` no-arg constructor — not records
- [ ] Every `@ManyToOne` / `@OneToOne` has `fetch = FetchType.LAZY`
- [ ] `@OneToMany` / `@ManyToMany` left lazy
- [ ] No association made `EAGER` to work around a `LazyInitializationException`
- [ ] `@Id` is a database-generated surrogate key, not a business field
- [ ] `@Enumerated(EnumType.STRING)` — never `ORDINAL`
- [ ] `hashCode` not based on the generated `id`; `equals` null-safe (or not overridden)
- [ ] `@Version` present where concurrent updates are possible
- [ ] Audit timestamps via `@CreatedDate`/`@LastModifiedDate`, not set by hand

### Queries & N+1

- [ ] List-then-navigate paths use a fetch join or `@EntityGraph`
- [ ] No `join fetch` of a collection combined with pagination (in-memory paging)
- [ ] At most one collection fetch-joined per query (no cartesian product)
- [ ] `@BatchSize` on collections that cannot be fetch-joined
- [ ] Read-only, few-column use cases use a DTO/interface projection, not a full entity
- [ ] Query count asserted in a `@DataJpaTest` for hot paths (`generate_statistics`)

### Transactions

- [ ] `@Transactional` on the service method, not the controller or repository
- [ ] Read paths are `@Transactional(readOnly = true)`
- [ ] Entity → DTO mapping happens inside the transaction
- [ ] Propagation left at `REQUIRED` unless a specific reason is documented
- [ ] No `@Transactional` relied on via self-invocation (same-bean internal call)
- [ ] `rollbackFor` set where a checked exception must roll back
- [ ] No entity type in any controller method signature

## Security

### Filter chain

- [ ] Exactly one `SecurityFilterChain` bean; no `WebSecurityConfigurerAdapter`
- [ ] Lambda DSL (`authorizeHttpRequests`, nested lambdas) — no `.authorizeRequests()`/`.and()`
- [ ] Public paths whitelisted narrowly and placed **before** the catch-all
- [ ] Chain ends on `.anyRequest().authenticated()` (or `.denyAll()`), never `.permitAll()`
- [ ] No `/**` or broad `permitAll()` that opens more than intended
- [ ] `requestMatchers` scoped to real paths, not accidentally matching everything

### Sessions & CSRF

- [ ] Token API: `SessionCreationPolicy.STATELESS` and CSRF disabled *because* there is no cookie
- [ ] Session/cookie app: CSRF left **enabled**
- [ ] CSRF not disabled merely to clear a 403

### Passwords & authentication

- [ ] A `PasswordEncoder` bean (delegating/bcrypt/argon2); no plaintext stored, logged, or compared
- [ ] Authentication uses `encoder.matches(raw, stored)`
- [ ] No credential literal in config (see DI & configuration)

### Tokens

- [ ] Resource server configured with `issuer-uri` (JWT) or introspection (opaque)
- [ ] No unvalidated bearer token accepted
- [ ] Claims mapped to authorities with a `JwtAuthenticationConverter` when the IdP claim isn't `ROLE_*`/`SCOPE_*`
- [ ] Rules consistently role-based or scope-based, not silently mixed

### Method security

- [ ] `@EnableMethodSecurity` (not `@EnableGlobalMethodSecurity`)
- [ ] Sensitive service methods carry `@PreAuthorize`
- [ ] `@PostAuthorize` used only when the decision needs the return value, never to gate a side effect
- [ ] Complex rules extracted to a bean (`@authz.canEdit(#id)`), not a long SpEL string
- [ ] Principal read via `@AuthenticationPrincipal`, not `SecurityContextHolder` in business code

## Testing

### Slice selection

- [ ] Narrowest slice that covers the objective; `@SpringBootTest` only for cross-layer/real-port tests
- [ ] Pure service logic tested without Spring (`@ExtendWith(MockitoExtension.class)` or plain `new`)
- [ ] `@WebMvcTest(TheController.class)` scoped to one controller
- [ ] Slice annotations imported from the Boot-4 packages (`...webmvc.test.autoconfigure`, etc.)

### Mocking

- [ ] `@MockitoBean` / `@MockitoSpyBean` — no `@MockBean`/`@SpyBean` (removed in Boot 4)
- [ ] BDDMockito `given/willReturn`; matchers all-or-nothing per stub
- [ ] Interactions verified only when the call *is* the behavior
- [ ] No unused stubs (strict stubbing); `lenient()` only where deliberately shared

### Assertions

- [ ] AssertJ `assertThat`; `isEqualByComparingTo` for every `BigDecimal`
- [ ] Controller responses asserted via `jsonPath`, not string equality
- [ ] Behavior asserted (status, body, DB row), not implementation detail

### Web & security

- [ ] Validation failure test asserts `400` + `application/problem+json`
- [ ] Every secured endpoint tests 200 (authorized), 403 (forbidden), 401 (unauthenticated)
- [ ] `@WithMockUser(roles = "ADMIN")` — no `ROLE_` prefix in the value
- [ ] Resource-server endpoints tested with `jwt()` post-processor

### Persistence

- [ ] `@DataJpaTest` + Testcontainers `@ServiceConnection`, not H2
- [ ] `@AutoConfigureTestDatabase(replace = NONE)` so the real DB is used
- [ ] `flush()` + `clear()` before reading back what was persisted
- [ ] No `@Transactional` on a service-boundary integration test
- [ ] Hot paths assert statement count (N+1 guard) where it matters

### Suite health

- [ ] Mock sets standardized so test classes share contexts (cache ≤ 32)
- [ ] `@DirtiesContext` only where a test truly corrupts shared state
