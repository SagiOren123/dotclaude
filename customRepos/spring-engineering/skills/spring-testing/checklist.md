# Testing Checklist

## Slice selection

- [ ] Narrowest slice that covers the objective; `@SpringBootTest` only for cross-layer/real-port tests
- [ ] Pure service logic tested without Spring (`@ExtendWith(MockitoExtension.class)` or plain `new`)
- [ ] `@WebMvcTest(TheController.class)` scoped to one controller
- [ ] Slice annotations imported from the Boot-4 packages (`...webmvc.test.autoconfigure`, etc.)

## Mocking

- [ ] `@MockitoBean` / `@MockitoSpyBean` — no `@MockBean`/`@SpyBean` (removed in Boot 4)
- [ ] BDDMockito `given/willReturn`; matchers all-or-nothing per stub
- [ ] Interactions verified only when the call *is* the behavior
- [ ] No unused stubs (strict stubbing); `lenient()` only where deliberately shared

## Assertions

- [ ] AssertJ `assertThat`; `isEqualByComparingTo` for every `BigDecimal`
- [ ] Controller responses asserted via `jsonPath`, not string equality
- [ ] Behavior asserted (status, body, DB row), not implementation detail

## Web & security

- [ ] Validation failure test asserts `400` + `application/problem+json`
- [ ] Every secured endpoint tests 200 (authorized), 403 (forbidden), 401 (unauthenticated)
- [ ] `@WithMockUser(roles = "ADMIN")` — no `ROLE_` prefix in the value
- [ ] Resource-server endpoints tested with `jwt()` post-processor

## Persistence

- [ ] `@DataJpaTest` + Testcontainers `@ServiceConnection`, not H2
- [ ] `@AutoConfigureTestDatabase(replace = NONE)` so the real DB is used
- [ ] `flush()` + `clear()` before reading back what was persisted
- [ ] No `@Transactional` on a service-boundary integration test
- [ ] Hot paths assert statement count (N+1 guard) where it matters

## Suite health

- [ ] Mock sets standardized so test classes share contexts (cache ≤ 32)
- [ ] `@DirtiesContext` only where a test truly corrupts shared state
