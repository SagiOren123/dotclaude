# Testing controllers: MockMvc, MockMvcTester, security

Source: Spring Framework testing reference; Spring Security test support. Adapted from the Apache-2.0
`spring-ai-community/spring-testing-skills` (see package `NOTICE`).

## The `@WebMvcTest` shape

```java
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import static org.mockito.BDDMockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
import static org.hamcrest.Matchers.*;

@WebMvcTest(OrderController.class)
class OrderControllerTest {

    @Autowired MockMvc mockMvc;
    @Autowired ObjectMapper objectMapper;
    @MockitoBean OrderService orders;          // @Service is not in the slice — mock it

    @Test
    void get_returnsOrder() throws Exception {
        given(orders.findById(1L)).willReturn(new OrderDto(1L, "SKU-1", 2, new BigDecimal("9.99")));

        mockMvc.perform(get("/orders/1").accept(MediaType.APPLICATION_JSON))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.sku").value("SKU-1"))
            .andExpect(jsonPath("$.quantity").value(2));
    }
}
```

`@WebMvcTest` loads controllers, `@RestControllerAdvice`, filters, and the security chain — not
`@Service`/`@Repository`. Mock those with `@MockitoBean`.

## Assert with `jsonPath`, not string equality

```java
.andExpect(jsonPath("$.items", hasSize(3)))
.andExpect(jsonPath("$.items[0].sku").value("SKU-1"))
.andExpect(jsonPath("$.internalField").doesNotExist())
```

JSON field order is not guaranteed; `content().string(...)` is brittle. `jsonPath` (with Hamcrest
matchers) targets fields.

## Validation and the advice

```java
@Test
void create_invalidBody_returns400ProblemJson() throws Exception {
    mockMvc.perform(post("/orders").contentType(MediaType.APPLICATION_JSON).content("{}"))
        .andExpect(status().isBadRequest())
        .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
        .andExpect(jsonPath("$.errors", hasSize(greaterThanOrEqualTo(1))));
}
```

`@WebMvcTest` picks up the `@RestControllerAdvice` in the same context, so error-shape tests belong
here — assert `application/problem+json` (see `spring-rest-api`).

## Security: test all three outcomes

`@WebMvcTest` auto-configures the filter chain. For every secured endpoint, cover
authenticated+authorized, authenticated+forbidden, and unauthenticated:

```java
@Test @WithMockUser(roles = "USER")
void get_asUser_200() throws Exception { ... }

@Test @WithMockUser(roles = "USER")            // not ADMIN
void delete_asUser_403() throws Exception {
    mockMvc.perform(delete("/orders/1")).andExpect(status().isForbidden());
}

@Test
void get_noAuth_401() throws Exception {
    mockMvc.perform(get("/orders/1")).andExpect(status().isUnauthorized());
}
```

**`roles` vs `authorities`:** `@WithMockUser(roles = "ADMIN")` grants authority `ROLE_ADMIN` (the
prefix is added for you) and matches `hasRole("ADMIN")`. `@WithMockUser(authorities = "orders:read")`
grants exactly `orders:read` and matches `hasAuthority("orders:read")`. Writing `roles = "ROLE_ADMIN"`
yields `ROLE_ROLE_ADMIN` and matches nothing.

For a resource server, put a JWT on the request instead of a mock user:

```java
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;

mockMvc.perform(get("/orders/1").with(jwt().jwt(j -> j.claim("scope", "orders:read"))))
    .andExpect(status().isOk());
```

## `MockMvcTester` and `RestTestClient` (Boot 4 / Framework 7)

- **`MockMvcTester`** is the AssertJ-native façade over MockMvc — fluent `assertThat(...)` instead of
  `andExpect(...)`, no checked `Exception`. Prefer it in new tests when the team is on AssertJ:

  ```java
  assertThat(mockMvcTester.get().uri("/orders/1")).hasStatusOk()
      .bodyJson().extractingPath("$.sku").isEqualTo("SKU-1");
  ```

- **`RestTestClient`** (new in Framework 7) is a non-reactive fluent test client that works against
  either MockMvc or a running server, and understands the new API-versioning inserter. Use it when you
  want one client style across slice and full-server tests.
