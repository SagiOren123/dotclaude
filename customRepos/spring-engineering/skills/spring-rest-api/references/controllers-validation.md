# Controllers, validation, and DTOs

Source: Spring Framework MVC reference (docs.spring.io/spring-framework/reference/web/webmvc.html),
Jakarta Bean Validation 3.1 (Jakarta EE 11).

## The controller shape

```java
@RestController
@RequestMapping("/orders")
class OrderController {

    private final OrderService orders;          // constructor-injected, final

    OrderController(OrderService orders) {
        this.orders = orders;
    }

    @GetMapping("/{id}")
    OrderDto get(@PathVariable long id) {
        return orders.findById(id);             // service returns a DTO
    }

    @GetMapping
    Page<OrderDto> list(Pageable pageable) {    // paged, never an unbounded List
        return orders.list(pageable);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    OrderDto create(@Valid @RequestBody CreateOrderRequest request) {
        return orders.create(request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void delete(@PathVariable long id) {
        orders.delete(id);
    }
}
```

No `@Autowired`: a single constructor is autowired by default. No `try`/`catch`: failures throw and
are handled by the advice (`problem-details.md`). No business logic: `create` delegates.

## `@ResponseStatus` vs `ResponseEntity`

- Fixed status for the happy path → `@ResponseStatus`. It reads cleanly and documents intent.
- Status computed at runtime, or you must set headers (e.g. `Location` on create) → `ResponseEntity`:

```java
@PostMapping
ResponseEntity<OrderDto> create(@Valid @RequestBody CreateOrderRequest request) {
    OrderDto created = orders.create(request);
    URI location = ServletUriComponentsBuilder.fromCurrentRequest()
            .path("/{id}").buildAndExpand(created.id()).toUri();
    return ResponseEntity.created(location).body(created);
}
```

Do not return `ResponseEntity<Object>` and hand-roll error statuses inside the controller — that is
the advice's job.

## DTOs are records; entities never cross the web boundary

```java
public record OrderDto(long id, String sku, int quantity, BigDecimal total) {}

public record CreateOrderRequest(
        @NotBlank String sku,
        @Positive int quantity) {}
```

Jackson 3 (Boot 4 default) serializes records without extra config. Map entity → DTO inside the
transaction (`spring-data-jpa`), so no lazy proxy reaches Jackson.

## Validation

- `@Valid` on the `@RequestBody` triggers Bean Validation. A violation throws
  `MethodArgumentNotValidException` **before** the method body runs.
- Constraints live on the record components: `@NotNull`, `@NotBlank`, `@Positive`, `@Email`, `@Size`,
  `@Past`. Nested objects need `@Valid` on the field to cascade.
- Validate a single path variable or query param with `@Validated` on the class and the constraint on
  the parameter (`@PathVariable @Positive long id`); a violation throws `ConstraintViolationException`.
- Both exceptions are translated to a `ProblemDetail` in the advice — see `problem-details.md`.

Validation is a boundary control, not a substitute for domain invariants. A service still rejects a
state it cannot honor; validation just stops the obviously malformed request cheaply.

## Pagination

- Accept `org.springframework.data.domain.Pageable`; Spring binds `?page=&size=&sort=`.
- Cap the maximum page size (`spring.data.web.pageable.max-page-size`, default 2000 — lower it).
- Return `Page<Dto>` (includes total count) or `Slice<Dto>` (no count, cheaper) — map entities to DTOs
  with `page.map(OrderDto::from)`.
