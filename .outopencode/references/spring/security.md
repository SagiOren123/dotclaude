# Security — one filter chain, deny by default, map claims correctly

Part of the Spring Boot deep dive. Siblings: `rest-api.md`, `di-configuration.md`, `data-jpa.md`, `testing.md`.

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
