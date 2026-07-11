# Anti-patterns

Each compiles and starts. Each leaves the app open, or locked in a way a test with one user misses.

## `permitAll()` after `anyRequest()`

```java
.authorizeHttpRequests(auth -> auth
    .anyRequest().authenticated()
    .requestMatchers("/public/**").permitAll());   // unreachable — anyRequest already matched
```

The first matching rule wins, so `/public/**` is secured and the `permitAll()` never fires. Worse is
the inverse — a broad `permitAll()` first that swallows paths you meant to protect. Order narrow
permits first, `anyRequest().authenticated()` last.

## Ending on `permitAll()`

```java
.anyRequest().permitAll();     // every unlisted endpoint is open
```

This is fail-open: any endpoint you forget to list is public, and a new controller added next quarter
is public by default. End on `authenticated()` or `denyAll()`.

## CSRF disabled on a cookie app

```java
http.csrf(csrf -> csrf.disable());   // in a form-login, session-cookie application
```

Correct for a stateless token API; a hole in a session app — it reopens cross-site request forgery,
because the browser auto-sends the session cookie. Disable CSRF only when there is no cookie to protect.

## Comparing passwords by re-encoding

```java
if (storedHash.equals(encoder.encode(rawPassword))) { ... }   // wrong, and often always false
```

bcrypt/argon2 embed a random salt, so `encode` returns a different string every call — this comparison
usually fails even for the right password, and tempts someone to "fix" it by storing plaintext. Use
`encoder.matches(rawPassword, storedHash)`.

## `hasRole('SCOPE_read')` / `hasAuthority('ADMIN')`

```java
.requestMatchers("/reports/**").hasRole("SCOPE_read")     // checks ROLE_SCOPE_read — never granted
.requestMatchers("/admin/**").hasAuthority("ADMIN")       // checks ADMIN, but the authority is ROLE_ADMIN
```

`hasRole('X')` checks authority `ROLE_X`; `hasAuthority('X')` checks exactly `X`. A JWT scope becomes
`SCOPE_read`, a role becomes `ROLE_ADMIN`. Mixing them silently denies (or, with the wrong mapping,
grants). Pick role- or scope-based and map claims to match.

## Accepting a token without validation

```java
String subject = JWT.decode(bearer).getSubject();   // decoded, not verified
```

Decoding a JWT is not validating it — anyone can forge one. Configure the resource server with an
`issuer-uri` (or introspection) so Spring verifies signature and expiry. Never trust a hand-decoded
token.

## `@PostAuthorize` gating a side effect

```java
@PostAuthorize("returnObject.ownerId == authentication.name")
public DocumentDto deleteAndReturn(long id) { repo.deleteById(id); return dto; }   // already deleted
```

`@PostAuthorize` runs after the method — the delete already happened before the check denied the
caller. Use `@PreAuthorize` for anything with an effect.

## Reading `SecurityContextHolder` in a service

```java
String user = SecurityContextHolder.getContext().getAuthentication().getName();
```

Ties the service to a thread-local, makes it painful to unit-test, and breaks under async/virtual-thread
execution if the context is not propagated. Pass the principal in, or inject `@AuthenticationPrincipal`
at the controller and hand the service what it needs.
