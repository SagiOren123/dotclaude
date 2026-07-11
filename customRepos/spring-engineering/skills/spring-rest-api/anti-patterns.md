# Anti-patterns

Each reads as working Spring. Each is a real defect the compiler and a green test can miss.

## Returning the entity

```java
@GetMapping("/{id}")
Order get(@PathVariable long id) {          // Order is a @Entity
    return repository.findById(id).orElseThrow();
}
```

Two failures at once. Jackson serializes lazy associations: either it triggers N+1 selects, or it
throws `LazyInitializationException` because the session closed at the service boundary. And every
column you add to the entity later silently joins the public API. Return a DTO `record`, mapped inside
the transaction.

## `try`/`catch` in the controller

```java
@GetMapping("/{id}")
ResponseEntity<?> get(@PathVariable long id) {
    try {
        return ResponseEntity.ok(service.findById(id));
    } catch (Exception e) {
        return ResponseEntity.status(500).body(e.getMessage());   // leaks, and inconsistent
    }
}
```

The next endpoint catches differently, so the same failure returns two shapes. And `e.getMessage()`
leaks internals to the client. Throw; let the one advice produce a `ProblemDetail`.

## Unbounded collection

```java
@GetMapping
List<Order> all() { return repository.findAll(); }   // fine at 10 rows, a incident at 10M
```

`findAll()` with no limit is a full table load into memory. Accept `Pageable`, return `Page`.

## `@Valid` forgotten

```java
@PostMapping
OrderDto create(@RequestBody CreateOrderRequest request) { ... }   // no @Valid → no validation
```

Without `@Valid`, the constraints on the record are inert and malformed input reaches the service. The
annotation compiles and the endpoint works for valid input, so it passes a happy-path test. Add
`@Valid`; add a test that posts `{}` and expects 400.

## A refused operation returning 200

```java
// The status code lies: business rule violated, but the response says success
@PostMapping
ResponseEntity<OrderDto> create(@Valid @RequestBody CreateOrderRequest req) {
    if (!inStock(req)) return ResponseEntity.ok(null);   // 200 with a null body
    ...
}
```

A refused operation is not a 200. Throw a domain exception mapped to `409`/`422`; the advice renders
the `ProblemDetail`. The status code is part of the contract.

## `ProblemDetail` with `about:blank` type

```java
ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, "duplicate SKU");   // type defaults to about:blank
```

Clients cannot branch on the human-readable `detail` string — it is prose and will be reworded. Set a
stable `type` URI per failure kind; that URI is the contract.

## `@RestControllerAdvice` that swallows everything

```java
@ExceptionHandler(Exception.class)
ProblemDetail handleAll(Exception ex) {
    return ProblemDetail.forStatusAndDetail(HttpStatus.INTERNAL_SERVER_ERROR, ex.getMessage());
}
```

A catch-all `Exception` handler turns a validation 400 and a not-found 404 into a 500, and leaks
`ex.getMessage()`. Handle specific exceptions with specific statuses; keep a catch-all only as a
last resort that logs server-side and returns a generic, safe 500.
