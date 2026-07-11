# Security Checklist

## Filter chain

- [ ] Exactly one `SecurityFilterChain` bean; no `WebSecurityConfigurerAdapter`
- [ ] Lambda DSL (`authorizeHttpRequests`, nested lambdas) — no `.authorizeRequests()`/`.and()`
- [ ] Public paths whitelisted narrowly and placed **before** the catch-all
- [ ] Chain ends on `.anyRequest().authenticated()` (or `.denyAll()`), never `.permitAll()`
- [ ] No `/**` or broad `permitAll()` that opens more than intended
- [ ] `requestMatchers` scoped to real paths, not accidentally matching everything

## Sessions & CSRF

- [ ] Token API: `SessionCreationPolicy.STATELESS` and CSRF disabled *because* there is no cookie
- [ ] Session/cookie app: CSRF left **enabled**
- [ ] CSRF not disabled merely to clear a 403

## Passwords & authentication

- [ ] A `PasswordEncoder` bean (delegating/bcrypt/argon2); no plaintext stored, logged, or compared
- [ ] Authentication uses `encoder.matches(raw, stored)`
- [ ] No credential literal in config (see `spring-di-config`)

## Tokens

- [ ] Resource server configured with `issuer-uri` (JWT) or introspection (opaque)
- [ ] No unvalidated bearer token accepted
- [ ] Claims mapped to authorities with a `JwtAuthenticationConverter` when the IdP claim isn't `ROLE_*`/`SCOPE_*`
- [ ] Rules consistently role-based or scope-based, not silently mixed

## Method security

- [ ] `@EnableMethodSecurity` (not `@EnableGlobalMethodSecurity`)
- [ ] Sensitive service methods carry `@PreAuthorize`
- [ ] `@PostAuthorize` used only when the decision needs the return value, never to gate a side effect
- [ ] Complex rules extracted to a bean (`@authz.canEdit(#id)`), not a long SpEL string
- [ ] Principal read via `@AuthenticationPrincipal`, not `SecurityContextHolder` in business code
