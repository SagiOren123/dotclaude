# The SecurityFilterChain

Source: Spring Security reference — Authentication & Authorization
(docs.spring.io/spring-security/reference).

## One bean, lambda DSL

```java
@Configuration
@EnableWebSecurity
class SecurityConfig {

    @Bean
    SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http
            .authorizeHttpRequests(auth -> auth
                .requestMatchers("/actuator/health", "/actuator/info").permitAll()
                .requestMatchers("/public/**").permitAll()
                .requestMatchers("/admin/**").hasRole("ADMIN")
                .anyRequest().authenticated())               // deny by default, LAST
            .sessionManagement(session -> session
                .sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .csrf(csrf -> csrf.disable())                    // OK: no session cookie to protect
            .oauth2ResourceServer(oauth2 -> oauth2.jwt(Customizer.withDefaults()));
        return http.build();
    }
}
```

`WebSecurityConfigurerAdapter` was removed in Spring Security 6. There is no `extends`; you expose a
`SecurityFilterChain` bean. The non-lambda DSL methods (`.authorizeRequests()`, `.and()`) are gone —
use `authorizeHttpRequests` and nested lambdas.

## Authorization order is significant

The first matching `requestMatcher` wins, top to bottom. Two consequences:

- **Narrow, public paths go first.** `permitAll()` for `/public/**` must appear before
  `.anyRequest().authenticated()`, or the deny-all rule matches first and the public path is secured.
- **`.anyRequest()` is always last.** It is the catch-all; anything after it is unreachable. Ending on
  `.anyRequest().authenticated()` (or `.denyAll()`) is what makes the config deny-by-default: a new
  endpoint added later is protected unless someone deliberately whitelists it.

Never end on `.anyRequest().permitAll()`. That opens every path you forgot to list.

## Session policy and CSRF go together

- **Stateless token API** → `SessionCreationPolicy.STATELESS` and `csrf.disable()`. There is no session
  cookie, so there is nothing for CSRF to protect; the token in the `Authorization` header is not
  auto-sent by a browser cross-site.
- **Session/cookie app** (server-rendered, form login) → keep CSRF **on**. Disabling it here reopens
  cross-site request forgery. If you are disabling CSRF, be sure it is because the app is stateless.

## Passwords

```java
@Bean
PasswordEncoder passwordEncoder() {
    return PasswordEncoderFactories.createDelegatingPasswordEncoder();   // bcrypt by default, upgradable
}
```

- Store only the encoded hash. Never store, log, or compare a plaintext password.
- The delegating encoder prefixes the hash with its algorithm (`{bcrypt}`, `{argon2}`), so you can
  migrate algorithms without breaking existing hashes.
- Authentication compares with `encoder.matches(raw, stored)` — never `stored.equals(encode(raw))`.
