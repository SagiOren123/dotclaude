---
name: spring-testing
description: Test a Spring Boot application to a consistent standard — the narrowest slice that covers the objective (@WebMvcTest, @DataJpaTest, @JsonTest) over @SpringBootTest, @MockitoBean instead of the removed @MockBean, BDDMockito and AssertJ idioms, MockMvc/MockMvcTester for controllers, @WithMockUser for security, and a real database via Testcontainers @ServiceConnection. Use when asked to write, add, or fix a test for a Spring controller, service, repository, or security rule, to mock a bean, to set up Testcontainers, or to diagnose a slow or flaky Spring test suite.
---

# Spring Testing

Produces tests that pin behavior and survive refactors: a slice per objective, real collaborators
mocked with `@MockitoBean`, the database real via Testcontainers, assertions on observable outcomes.

The rules are in `~/gitClones/dotclaude/customRepos/spring-engineering/CLAUDE.md`. This skill is how to apply them. Parts of it are adapted from the
Apache-2.0 `spring-ai-community/spring-testing-skills` — see the package `NOTICE`.

## Start here

1. **Pick the narrowest slice.** `@WebMvcTest` for a controller, `@DataJpaTest` for a repository,
   `@JsonTest` for serialization. Escalate to `@SpringBootTest` only for cross-layer integration.
   `references/slices.md`.
2. **`@MockitoBean`, not `@MockBean`.** `@MockBean` was removed in Boot 4. Stub with BDDMockito
   `given(...).willReturn(...)`. `references/mockito-assertj.md`.
3. **A real database, not H2.** `@DataJpaTest` + Testcontainers `@ServiceConnection`, with
   `@AutoConfigureTestDatabase(replace = NONE)`. `references/testcontainers.md`.
4. **Assert behavior, not implementation.** The response body and status, the row in the database — not
   which mock method was called, unless the call *is* the behavior.
5. **Check `anti-patterns.md`**, then run `checklist.md`.

## The dependency Boot 4 no longer gives you

Boot 4 split the slice annotations out of `spring-boot-starter-test` into per-module test starters.
`spring-boot-starter-test` alone leaves `@WebMvcTest` and `@DataJpaTest` off the classpath, and the
compiler says only `cannot find symbol` — it cannot tell you a starter is missing.

| Slice | Test starter to add |
|---|---|
| `@WebMvcTest`, `@AutoConfigureMockMvc` | `spring-boot-starter-webmvc-test` |
| `@DataJpaTest` | `spring-boot-starter-data-jpa-test` |
| `@WithMockUser` and the security filters | `spring-boot-starter-security-test` |

## References

| File | Covers |
|---|---|
| `references/slices.md` | The pyramid, each slice annotation (Boot 4 packages), context caching, `@MockitoBean` migration |
| `references/mockmvc-rest.md` | MockMvc & `MockMvcTester`, `jsonPath`, validation/advice tests, `@WithMockUser`, `RestTestClient` |
| `references/mockito-assertj.md` | BDDMockito `given/willReturn`, matchers, `ArgumentCaptor`, AssertJ idioms, `BigDecimal` |
| `references/testcontainers.md` | `@ServiceConnection`, why not H2, `@DataJpaTest` flush/clear, the `@Transactional` trap, query-count checks |

## The three most often broken

**`@SpringBootTest` for everything.** Loading the full context for a controller test is 5–30s instead
of 1–3s, and it hides which layer a failure is in. Use the slice; escalate deliberately.
`references/slices.md`.

**`@WithMockUser(roles = "ROLE_ADMIN")`.** `@WithMockUser` adds the `ROLE_` prefix itself, so this
becomes authority `ROLE_ROLE_ADMIN` and never matches `hasRole("ADMIN")` — the test 403s and someone
"fixes" it by loosening the rule. Use `roles = "ADMIN"`. `references/mockmvc-rest.md`.

**`@DataJpaTest` that never hits the database.** Save an entity and read it back without `flush()` +
`clear()`, and the read returns it from the first-level cache — the query under test never runs. And
the default H2 replacement means your PostgreSQL SQL is never exercised at all.
`references/testcontainers.md`.

## Verify

```bash
./mvnw -q test                                    # the suite is green
grep -rn "@MockBean\|@SpyBean" src/test           # removed in Boot 4 — must be empty
grep -rn "roles = \"ROLE_" src/test               # the double-prefix bug — must be empty
# Watch the log for "Starting ... Application" lines: one per distinct context. Past ~32 the cache
# thrashes and the suite time collapses. Standardize the mock set to share contexts.
```

A test is done when it fails for the right reason — change the behavior and it goes red, refactor the
internals and it stays green — and, concretely: every test sits on the narrowest slice that covers its
objective, no `@MockBean`/`@SpyBean` survives, every assertion names an observable outcome rather than
a mock interaction, and any test that touches SQL runs against the production engine.
