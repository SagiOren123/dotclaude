---
name: spring-di-config
description: Wire Spring beans and configuration to a consistent standard — constructor injection with final fields, type-safe @ConfigurationProperties records instead of scattered @Value, profiles for environment differences, and externalized secrets. Use when asked to wire a bean, inject a dependency, add configuration or application properties, set up profiles, read environment-specific settings, or refactor @Autowired field injection.
---

# Spring DI & Configuration

Produces wiring that a reader can follow and a test can construct: constructor injection, one bean one
responsibility, configuration bound to typed records, secrets kept out of the source tree.

The rules are in `~/gitClones/dotclaude/customRepos/spring-engineering/CLAUDE.md`. This skill is how to apply them to beans and config.

## Start here

1. **Inject through the constructor.** Fields are `private final`. A class with one constructor needs
   no `@Autowired`. This is what makes the class testable without Spring.
2. **Let the constructor tell the truth.** Its parameter list is the class's real dependency count, in
   public view. When that list grows uncomfortable, the class is doing too much — split it. The
   discomfort is the signal working; `@Autowired` on a field just silences it.
3. **Bind config to a `@ConfigurationProperties` record**, not to a scatter of `@Value` strings.
4. **Secrets come from the environment**, never from a committed `application.yml`.
5. **Check `anti-patterns.md`**, then run `checklist.md`.

## References

| File | Covers |
|---|---|
| `references/dependency-injection.md` | Constructor injection, `@Component` vs `@Bean`, optional deps, collections, circular-dependency cure |
| `references/configuration-properties.md` | `@ConfigurationProperties` records, validation, profiles, property precedence, secrets |

## The three most often broken

**Field injection.** `@Autowired SomeService svc;` compiles, runs, and cannot be constructed in a
plain unit test — you are forced into `@SpringBootTest` or reflection. It also hides how many
dependencies the class really has. Constructor-inject; keep the field `final`.

**`@Value` sprawl.** Fifteen `@Value("${...}")` fields across five classes is fifteen places a typo
in a key fails silently at runtime. One `@ConfigurationProperties` record validates the whole group at
startup and gives you one type to inject.

**Secrets in `application.yml`.** A password committed to the repo is compromised the moment it is
pushed, and rotating it means a code change. Reference an environment variable
(`${DB_PASSWORD}`) that a secret manager supplies; keep the literal out of git.

## Verify

```bash
./mvnw -q test
# a typed config binds and validates at startup — a bad value fails fast, it does not run degraded
./mvnw -q spring-boot:run -Dspring-boot.run.arguments=--app.retry.max-attempts=-1  # should refuse to start
git grep -nE 'password|secret|token|api[-_]?key' -- 'src/**/application*.yml' && echo 'SECRET IN CONFIG'
```

Wiring is done when: every dependency is a constructor parameter, no `@Value` sits outside a
`@ConfigurationProperties` type, and no secret literal is in a tracked file.
