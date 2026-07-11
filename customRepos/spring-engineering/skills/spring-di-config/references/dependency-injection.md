# Dependency injection

Source: Spring Framework Core reference — IoC container
(docs.spring.io/spring-framework/reference/core/beans.html).

## Constructor injection, always

```java
@Service
class OrderService {

    private final OrderRepository repository;
    private final PricingClient pricing;

    OrderService(OrderRepository repository, PricingClient pricing) {
        this.repository = repository;
        this.pricing = pricing;
    }
}
```

- One constructor → Spring autowires it, no `@Autowired` annotation required.
- Fields are `final`: the object is fully initialized once constructed and cannot be left half-wired.
- The class constructs in a unit test with `new OrderService(mockRepo, mockPricing)` — no Spring
  context, no reflection.

Setter and field injection exist; do not use them. Field injection (`@Autowired` on a field) makes the
dependency invisible to constructors and impossible to set `final`. Setter injection implies the
dependency is optional, which it rarely is.

## `@Component` (and stereotypes) vs `@Bean`

- Your own class you control the source of → annotate it `@Service` / `@Repository` / `@Component` and
  let component scanning find it.
- A type you do **not** own (a library class), or one that needs construction logic → declare it with
  an `@Bean` method in a `@Configuration` class.

```java
@Configuration
class HttpConfig {
    @Bean
    RestClient pricingClient(RestClient.Builder builder,
                             @Value("${pricing.base-url}") String baseUrl) {
        return builder.baseUrl(baseUrl).build();
    }
}
```

`@Bean` method parameters are themselves injected — that is how you compose beans.

## Optional and collection dependencies

- Genuinely optional collaborator → constructor parameter of type `Optional<T>` or `@Nullable T`, not a
  field-injected `@Autowired(required = false)`.
- "All beans of a type" → inject `List<T>` or `Map<String, T>` (bean name → bean). Spring fills it.
  Order the list with `@Order` or by implementing `Ordered`.

```java
OrderValidator(List<ValidationRule> rules) {   // every ValidationRule bean, in @Order sequence
    this.rules = rules;
}
```

## Qualifying among several candidates

When more than one bean satisfies a type, disambiguate with `@Qualifier("name")` on the parameter, or
mark one `@Primary`. Prefer `@Qualifier` at the injection point — it is explicit — over a `@Primary`
that silently wins everywhere.

## Circular dependencies are a design smell

`A` needs `B` and `B` needs `A` cannot both be constructor-injected — the container cannot build either
first, and Boot 4 refuses the cycle at startup (it does not silently paper over it). Do not "fix" it
with field injection or `@Lazy`. Extract the shared logic into a third bean `C` that both depend on, or
merge the two if they are really one responsibility.
