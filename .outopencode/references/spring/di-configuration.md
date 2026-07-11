# DI & configuration — constructor injection, typed config, real secrets

Part of the Spring Boot deep dive. Siblings: `rest-api.md`, `data-jpa.md`, `security.md`, `testing.md`.

**Constructor injection, `private final` fields, no `@Autowired`.** A single constructor is all
Spring needs. The real payoff isn't style — it's that the parameter list is the class's honest
dependency count in public view. When it gets uncomfortable (6+ params), that discomfort is the
signal to split the class; `@Autowired` on a field just muffles the signal, and worse, makes the
class unconstructable in a plain unit test (forces `@SpringBootTest` or reflection).

**`@ConfigurationProperties` records, not `@Value` sprawl.** Fifteen `@Value("${...}")` strings
across five classes means fifteen places a key typo fails silently at runtime. One typed record
validates the whole group at startup — Bean Validation annotations on record components work here
too (`@NotBlank`, `@Positive`), so a bad value refuses to start rather than running degraded:

```java
@ConfigurationProperties("app.retry")
@Validated
record RetryProperties(@Positive int maxAttempts, Duration backoff) {}
```

Enable with `@EnableConfigurationProperties` or component-scan registration; inject the record
like any other bean.

**Secrets never live in a committed `application.yml`.** Reference `${DB_PASSWORD}` and let the
environment or a secret manager supply the literal — a password in git is compromised the moment
it's pushed, and rotation becomes a code change instead of an operational one. Property precedence
(env vars > command-line args > profile-specific file > base file) is what lets the same jar run
unmodified across dev/stage/prod; profiles select *which* file, never which secret.

**Bean vs `@Component`:** `@Component` for your own classes, `@Bean` inside `@Configuration` for
third-party types you don't own or that need constructor arguments Spring can't autowire alone.
Circular dependency between two constructor-injected beans is a design smell, not a puzzle to
solve with `@Lazy` — it usually means the two responsibilities should merge or a third collaborator
should mediate.
