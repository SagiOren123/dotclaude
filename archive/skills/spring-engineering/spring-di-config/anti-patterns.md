# Anti-patterns

Each compiles and runs. Each hides a dependency, a failure, or a secret.

## Field injection

```java
@Service
class OrderService {
    @Autowired private OrderRepository repository;   // invisible dependency, cannot be final
}
```

You cannot write `new OrderService(mockRepo)` — the field is set by reflection, so a unit test is
forced into `@SpringBootTest` or `ReflectionTestUtils`. The dependency count is also hidden: a class
can accrue ten `@Autowired` fields and still look small. Constructor-inject, keep the field `final`.

## `@Value` scattered across the codebase

```java
@Value("${app.retry.max-attempts}") private int maxAttempts;   // here…
@Value("${app.retry.backoff}")      private String backoff;    // …and in four other classes
```

A typo in the key fails at runtime, not at startup, and only when that field is first read. The
`backoff` is a `String` you must parse by hand. Bind the group to a `@ConfigurationProperties` record;
one `@Validated` type checks every value when the context builds.

## `@Value` with no default that silently binds a wrong value

```java
@Value("${feature.flag}") private boolean flag;   // absent property → startup fails, or worse, binds false
```

Relying on a property's absence to mean `false` is a trap the day someone renames the key. Make intent
explicit with a typed, validated properties record and a real default, or `@Value("${feature.flag:false}")`.

## Injecting `ApplicationContext` to fetch a bean

```java
class OrderService {
    @Autowired ApplicationContext ctx;
    void run() { ctx.getBean(PricingClient.class).price(...); }   // service locator anti-pattern
}
```

This is manual service location: it hides the real dependency from the constructor and from tests.
Inject `PricingClient` directly.

## Secret in `application.yml`

```yaml
spring:
  datasource:
    password: hunter2          # committed, therefore compromised, and rotation is a code change
```

The moment this is pushed, the credential is in git history forever. Use `${DB_PASSWORD}` and supply
the value from the environment.

## `if (profile.equals("prod"))` in code

```java
if (environment.acceptsProfiles(Profiles.of("prod"))) {
    sender = new RealEmailSender();
} else {
    sender = new NoOpEmailSender();
}
```

Environment branching in code is untestable and drifts from the actual profile config. Declare two
beans, each `@Profile`-scoped, and inject the interface.

## Circular dependency papered over with `@Lazy`

```java
class A { A(@Lazy B b) { ... } }
class B { B(A a) { ... } }
```

`@Lazy` makes the cycle start, but the design is still wrong: two beans that each need the other are
usually one responsibility split badly, or they share a third thing. Extract that third bean; do not
hide the cycle behind a proxy.
