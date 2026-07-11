# Configuration properties, profiles, and secrets

Source: Spring Boot reference — Externalized Configuration
(docs.spring.io/spring-boot/reference/features/external-config.html).

## Bind a group of settings to a record

```java
@ConfigurationProperties(prefix = "app.retry")
@Validated
public record RetryProperties(
        @Positive int maxAttempts,
        @NotNull Duration backoff) {

    public RetryProperties {
        // canonicalize / default here if needed
    }
}
```

Enable binding once, then inject the record like any bean:

```java
@ConfigurationPropertiesScan          // on a @Configuration class or the main class
class Application { ... }

@Service
class RetryingClient {
    private final RetryProperties retry;
    RetryingClient(RetryProperties retry) { this.retry = retry; }
}
```

```yaml
app:
  retry:
    max-attempts: 3
    backoff: 500ms          # relaxed binding: kebab-case key, Duration parsed from "500ms"
```

Why a record beats scattered `@Value`:

- **One place, validated at startup.** `@Validated` + Jakarta constraints reject a bad value when the
  context builds — the app fails fast instead of running with `maxAttempts = -1`.
- **Type-safe.** `Duration`, `DataSize`, enums, nested records, `List`/`Map` all bind. `@Value` gives
  you a `String` and a manual parse.
- **Relaxed binding.** `max-attempts`, `maxAttempts`, `MAX_ATTEMPTS` all map to the same component, so
  an environment variable (`APP_RETRY_MAX_ATTEMPTS`) overrides the file with no extra work.

## Profiles for environment differences

- Put environment-specific values in `application-<profile>.yml` (`application-prod.yml`), and select
  with `SPRING_PROFILES_ACTIVE=prod`. The base `application.yml` holds shared defaults.
- Annotate a bean `@Profile("prod")` when it should exist only in that environment.
- **Never branch on the environment in code** (`if (env.equals("prod"))`). That is what profiles are
  for, and the `if` is untestable and easy to get wrong.

## Property precedence (highest wins)

Command-line args → environment variables → profile-specific files → `application.yml` → defaults in
`@ConfigurationProperties`. This is why an env var can override a committed default without touching the
file — and why a secret belongs in the environment.

## Secrets

- **No secret literal in any tracked file.** Not in `application.yml`, not in a profile file, not in a
  comment.
- Reference an environment-supplied value: `password: ${DB_PASSWORD}`. The value comes from a secret
  manager, a Kubernetes Secret, or the process environment.
- Fail loudly if a required secret is absent — a placeholder with no value and no default should stop
  startup, not default to something insecure.

```bash
# a fast guard for review / pre-commit
git grep -nE '(password|secret|token|api[-_]?key)\s*:\s*\S' -- 'src/**/application*.y*ml'
```
