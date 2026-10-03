---
name: spring-rules
description: "Non-negotiables for any Spring Boot service. Load before writing, changing, or reviewing it."
---

# Spring Boot Engineering

Non-negotiables for any Spring Boot service. These are defaults, not overrides: where the project's own config, its CLAUDE.md, or the user says otherwise, follow them and name the rule you are departing from.

## Baseline

- **Spring Boot 4.1 on Java 25 (LTS).** Spring Framework 7, Jakarta EE 11 (`jakarta.*`), Jackson 3.
- Boot 3.x is out of OSS support (3.5 ended 2026-06-30). Target 4.x; call out 3.x deltas only for maintenance work, never write new 3.x.
- Java *language* idioms (records, sealed types, pattern matching, virtual threads) live in the sibling `java-engineering` package, not here.

## Dependency injection

- **Constructor injection only.** No `@Autowired` on fields, no field/setter injection. Dependencies are `private final`.
- A single constructor needs no `@Autowired`. Never inject `ApplicationContext` to look a bean up by hand.
- A bean does one thing. No business logic in a controller; no persistence in a service that a repository should own.

## Web / REST

- Controllers are thin: bind, validate, delegate, map. Business logic lives in a service.
- Validate every request body with `@Valid` and Jakarta Bean Validation. Never trust input.
- Return DTOs (`record`s), never entities. Never return an unbounded collection — page it.
- Errors are `ProblemDetail` (RFC 9457, `application/problem+json`), assembled in **one** `@RestControllerAdvice`.
- Version APIs with the built-in strategy (Framework 7), not by forking `/v2/` controllers by hand.

## Persistence

- `@Transactional` on the **service** layer, never on controllers or repositories. Read paths are `readOnly = true`.
- Map entities to DTOs **inside** the transaction. Never let a lazy proxy escape to the web layer.
- No `FetchType.EAGER`. Solve N+1 with a fetch join or an entity graph, not by eager-mapping every association.
- Default propagation is `REQUIRED`. Do not reach for `REQUIRES_NEW`/`NESTED` without knowing why.

## Security

- Exactly one `SecurityFilterChain` bean. `WebSecurityConfigurerAdapter` is removed — do not look for it.
- **Deny by default:** end the matcher chain with `.anyRequest().authenticated()`; whitelist public paths explicitly.
- Passwords go through a `PasswordEncoder` (bcrypt/argon2). Never store, log, or compare plaintext.
- Token APIs are stateless: validate JWT/opaque tokens with the resource server. Disable CSRF **only** for stateless token auth.
- Method security via `@EnableMethodSecurity` + `@PreAuthorize`. The legacy `@Secured` / `@EnableGlobalMethodSecurity` are dead.

## Configuration

- Externalize config as type-safe `@ConfigurationProperties` records — not scattered `@Value` strings.
- **Secrets never sit in `application.yml` or git.** They come from the environment or a secret manager.
- Environment differences are `@Profile`s and profile-specific property files, never `if (env.equals("prod"))` in code.

## Testing

- Default to a **slice**, not `@SpringBootTest`: `@WebMvcTest`, `@DataJpaTest`, `@JsonTest`.
- `@MockitoBean` / `@MockitoSpyBean` — `@MockBean` was removed in Boot 4. Stub with BDDMockito (`given/willReturn`).
- Integration tests hit a real database via Testcontainers `@ServiceConnection`. H2 is not a substitute for the production engine.
- Assert with AssertJ. `isEqualByComparingTo` for `BigDecimal`, never `isEqualTo`.

## Build

- Every commit passes formatting (Spotless) and static analysis (Checkstyle), pinned in the project's own build.

## Where the reasoning lives

Rules above are terse on purpose. The authority and the exact wording behind each:

| Need | Skill |
|---|---|
| Controllers, validation, error responses, API versioning, OpenAPI | the `spring-rest-api` skill |
| DI wiring, profiles, type-safe configuration | the `spring-di-config` skill |
| JPA entities, queries, N+1, transaction boundaries | the `spring-data-jpa` skill |
| Auth, the filter chain, method security, resource server | the `spring-security` skill |
| Slice tests, MockMvc, `@MockitoBean`, Testcontainers | the `spring-testing` skill |
| Java language & idioms (records, sealed, virtual threads) | sibling `java-engineering` package |
