---
name: spring-security
description: Configure Spring Security to a consistent standard — a single SecurityFilterChain bean with the lambda DSL, deny-by-default authorization, method security with @EnableMethodSecurity and @PreAuthorize, stateless JWT/OAuth2 resource-server validation, and correct password encoding and CSRF handling. Use when asked to add authentication or authorization, secure an endpoint, configure the filter chain, validate JWTs, set up OAuth2/OIDC, encode passwords, or review security configuration in Spring Boot.
---

# Spring Security

Produces one filter chain that denies by default, authenticates the way the service actually needs
(token or session), and authorizes both at the URL and the method. No deprecated adapter, no plaintext
password, no accidentally-open endpoint.

The rules are in `~/gitClones/dotclaude/customRepos/spring-engineering/CLAUDE.md`. This skill is how to apply them.

## Start here

1. **One `SecurityFilterChain` bean, lambda DSL.** It is the whole configuration surface;
   `WebSecurityConfigurerAdapter` was removed in Spring Security 6. See `references/filter-chain.md`.
2. **Deny by default.** The authorization chain ends with `.anyRequest().authenticated()`; public
   paths are whitelisted explicitly and appear *before* it.
3. **Stateless token APIs** validate JWT/opaque tokens with the resource server; disable CSRF only
   because there is no session cookie to protect. See `references/resource-server.md`.
4. **Authorize at the method too** with `@EnableMethodSecurity` + `@PreAuthorize` for anything
   URL rules cannot express. See `references/method-security.md`.
5. **Check `anti-patterns.md`**, then run `checklist.md`.

## References

| File | Covers |
|---|---|
| `references/filter-chain.md` | The `SecurityFilterChain` bean, authorization matchers, session policy, CSRF, `PasswordEncoder` |
| `references/method-security.md` | `@EnableMethodSecurity`, `@PreAuthorize`/`@PostAuthorize`, SpEL, `@AuthenticationPrincipal` |
| `references/resource-server.md` | JWT and opaque-token validation, authority mapping, scopes vs roles |

## The three most often broken

**`permitAll()` too broad, or matched after `anyRequest`.** Order matters: the first matching rule
wins. A `permitAll()` placed after `.anyRequest().authenticated()` never fires; a `/**` permit opens
the app. Whitelist narrow paths first, deny everything else last. `references/filter-chain.md`.

**CSRF disabled on a session-cookie app.** Disabling CSRF is correct for a stateless token API and
dangerous for one that authenticates with a session cookie — it reopens cross-site request forgery.
Disable it because the app is stateless, not to make a 403 go away. `references/filter-chain.md`.

**Roles vs scopes vs authorities confusion.** `hasRole("ADMIN")` checks authority `ROLE_ADMIN`;
`hasAuthority("SCOPE_read")` checks a JWT scope. Mapping JWT claims to the wrong authority silently
denies or over-grants. `references/resource-server.md`.

## Verify

```bash
./mvnw -q test           # @WebMvcTest auto-configures the filter chain; see spring-testing

# an unauthenticated request to a protected path is 401, not 200
curl -s -o /dev/null -w '%{http_code}\n' localhost:8080/orders            # expect 401
# a token without the required scope/role is 403
curl -s -o /dev/null -w '%{http_code}\n' -H "Authorization: Bearer $LOW_PRIV" localhost:8080/admin  # 403
```

Security is done when: one chain denies by default, no endpoint is open that should not be, passwords
go through a `PasswordEncoder`, and method rules cover what URL rules cannot.
