# DI & Configuration Checklist

## Injection

- [ ] Every dependency is a constructor parameter
- [ ] Fields holding dependencies are `private final`
- [ ] No `@Autowired` on any field or setter
- [ ] Single-constructor classes omit `@Autowired`
- [ ] `ApplicationContext` / `BeanFactory` not injected to look beans up by hand
- [ ] Multiple candidates disambiguated with `@Qualifier` (preferred) or one `@Primary`
- [ ] Own classes use stereotypes (`@Service`/`@Repository`); library types use `@Bean` methods
- [ ] No circular dependency — extract a third bean instead of `@Lazy`/field injection

## Configuration

- [ ] Related settings bound to a `@ConfigurationProperties` record, not loose `@Value`s
- [ ] Binding enabled once (`@ConfigurationPropertiesScan` or `@EnableConfigurationProperties`)
- [ ] `@Validated` + Jakarta constraints on the record — bad values fail at startup
- [ ] Typed values use `Duration`/`DataSize`/enums, not hand-parsed `String`s
- [ ] `@Value` reserved for one-off, un-grouped values only

## Profiles & secrets

- [ ] Environment differences live in `application-<profile>.yml`, not in `if` statements
- [ ] Environment-only beans annotated `@Profile`
- [ ] No secret literal in any tracked file (`application*.yml`, comments included)
- [ ] Secrets referenced as `${ENV_VAR}`, supplied by the environment / secret manager
- [ ] A missing required secret stops startup rather than defaulting
