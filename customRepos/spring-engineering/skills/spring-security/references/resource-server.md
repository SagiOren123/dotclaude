# OAuth2 resource server (JWT / opaque tokens)

Source: Spring Security reference — OAuth2 Resource Server
(docs.spring.io/spring-security/reference/servlet/oauth2/resource-server).

A resource server validates a token that some authorization server issued; it does not log users in
itself. This is the right model for a stateless API.

## JWT validation

```yaml
spring:
  security:
    oauth2:
      resourceserver:
        jwt:
          issuer-uri: https://auth.example.com/realms/app   # discovers keys via /.well-known
```

```java
.oauth2ResourceServer(oauth2 -> oauth2.jwt(Customizer.withDefaults()))
```

With `issuer-uri`, Spring fetches the signing keys from the discovery document and validates signature,
`exp`, and `iss` on every request. You do not verify signatures by hand.

## Opaque tokens

If the tokens are not JWTs, introspect them against the authorization server instead:

```yaml
spring.security.oauth2.resourceserver.opaquetoken:
  introspection-uri: https://auth.example.com/introspect
  client-id: ...
  client-secret: ...        # a secret — supply from the environment, not the file
```

```java
.oauth2ResourceServer(oauth2 -> oauth2.opaqueToken(Customizer.withDefaults()))
```

## Roles vs scopes vs authorities — the part that silently mis-authorizes

Spring maps token claims to `GrantedAuthority` objects, and the naming matters:

- By default, each **scope** in the token becomes authority `SCOPE_<scope>`. `hasAuthority('SCOPE_read')`
  or `hasRole` will **not** match a scope unless you remap.
- `hasRole('ADMIN')` checks authority `ROLE_ADMIN`. If your identity provider puts roles in a `roles`
  or `realm_access.roles` claim, they are **not** `ROLE_*` until you convert them.

Map claims to authorities explicitly with a `JwtAuthenticationConverter`:

```java
@Bean
JwtAuthenticationConverter jwtAuthConverter() {
    var authorities = new JwtGrantedAuthoritiesConverter();
    authorities.setAuthorityPrefix("ROLE_");          // so hasRole(...) works
    authorities.setAuthoritiesClaimName("roles");     // wherever your IdP puts them

    var converter = new JwtAuthenticationConverter();
    converter.setJwtGrantedAuthoritiesConverter(authorities);
    return converter;
}
```

Then `.jwt(jwt -> jwt.jwtAuthenticationConverter(jwtAuthConverter()))`.

Decide once whether your rules are scope-based (`hasAuthority('SCOPE_orders:write')`) or role-based
(`hasRole('ADMIN')`) and map consistently. Mixing them is how an endpoint ends up open to a token that
should not reach it, or 403-ing a token that should.

## Do not

- Do not accept a token you cannot validate (no `issuer-uri`, no introspection). An unvalidated bearer
  token is no auth at all.
- Do not read claims for authorization decisions in controllers; map them to authorities and let
  `@PreAuthorize` / the filter chain decide.
