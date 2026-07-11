# Test slices

Source: Spring Boot reference — Testing; Andy Wilkinson, "Testing Spring Boot Applications". Adapted
from the Apache-2.0 `spring-ai-community/spring-testing-skills` (see package `NOTICE`).

## The pyramid: narrowest slice that covers the objective

| Priority | Annotation | Loads | Typical startup |
|---|---|---|---|
| 1 | plain unit test (no Spring) | one class | < 100ms |
| 2 | `@WebMvcTest` | MVC controllers, advice, filters, security chain | 1–3s |
| 3 | `@DataJpaTest` | entities, repositories, `DataSource`, `TestEntityManager` | 2–5s |
| 4 | `@JsonTest` | Jackson config + your DTOs | < 1s |
| 5 | `@SpringBootTest` | the whole context | 5–30s |
| 6 | `@SpringBootTest(webEnvironment = RANDOM_PORT)` | context + a real server | 10–30s+ |

- A service with mocked collaborators is a **plain unit test** — no Spring at all. Reach for it first.
- `@WebMvcTest` for any controller test: it auto-configures the Spring Security filter chain, so you
  test security rules without `@SpringBootTest`.
- `@DataJpaTest` for JPQL/native queries, projections, auditing, constraints.
- `@SpringBootTest` only when the thing under test spans layers (service + security + persistence) or
  needs a real port (WebSocket, an HTTP client).

## Boot 4 moved the slice annotations

Boot 4 modularized into smaller jars, and the slice annotations moved packages. Import from the new
locations:

```java
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.jpa.test.autoconfigure.TestEntityManager;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase;
```

Old `org.springframework.boot.test.autoconfigure.*` paths are gone.

## …and moved them out of `spring-boot-starter-test`

The same modularization split the annotations into per-module test artifacts. In Boot 4,
`spring-boot-starter-test` **does not** put `@WebMvcTest` or `@DataJpaTest` on the classpath — it
carries JUnit, AssertJ, Mockito, and the core `@SpringBootTest` machinery, and nothing slice-specific.
Add the starter for each slice you use:

```xml
<dependency>
  <groupId>org.springframework.boot</groupId>
  <artifactId>spring-boot-starter-webmvc-test</artifactId>   <!-- @WebMvcTest, @AutoConfigureMockMvc -->
  <scope>test</scope>
</dependency>
<dependency>
  <groupId>org.springframework.boot</groupId>
  <artifactId>spring-boot-starter-data-jpa-test</artifactId>  <!-- @DataJpaTest -->
  <scope>test</scope>
</dependency>
<dependency>
  <groupId>org.springframework.boot</groupId>
  <artifactId>spring-boot-starter-security-test</artifactId>  <!-- @WithMockUser -->
  <scope>test</scope>
</dependency>
```

So an unresolved `WebMvcTest` has two possible causes, and they look identical to the compiler
(`cannot find symbol`): you kept a Boot 3 import path, **or** you kept a Boot 3 dependency list.
Check the import first, the POM second.

## Scope the slice

```java
@WebMvcTest(OrderController.class)      // this controller only
class OrderControllerTest { ... }
```

Bare `@WebMvcTest` loads *every* controller in the context — slower, and a failure elsewhere fails this
test. Always name the controller under test.

## `@MockitoBean` replaces `@MockBean`

`@MockBean`/`@SpyBean` were deprecated in Boot 3.4 and **removed in Boot 4**. Use the Spring Framework
bean-override annotations:

```java
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;

@MockitoBean UserService userService;      // was @MockBean
@MockitoSpyBean AuditLog auditLog;         // was @SpyBean
```

A migration that leaves one `@MockBean` behind fails to compile against Boot 4 — that is the tell.

## Context caching is the #1 suite-speed pitfall

Spring caches the `ApplicationContext` across test classes, keyed by the exact configuration —
`@MockitoBean` set, `@ActiveProfiles`, `@TestPropertySource`, `@Import`. Any difference builds a new
context.

- **Standardize mock sets.** Two `@WebMvcTest` classes with different `@MockitoBean` combinations are
  two contexts. Give controllers that share dependencies the same mock set so they share one.
- The default cache holds **32** contexts; past that, LRU eviction rebuilds contexts constantly and the
  suite crawls.
- `@DirtiesContext` evicts the context after the class — use it only when a test genuinely corrupts
  shared state, never as routine cleanup (that is `@Transactional` rollback's job) or to paper over a
  flaky test.
