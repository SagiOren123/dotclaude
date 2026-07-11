# REST API — problem details, versioning, thin controllers

Part of the Spring Boot deep dive. Baseline: Spring Boot 4.1, Spring Framework 7, Java 25.
Siblings: `di-configuration.md`, `data-jpa.md`, `security.md`, `testing.md`.

**Controller does four things**: bind, validate, delegate, map. A business rule inside a
controller method is a rule in the wrong layer. Request/response types are `record`s — never
JPA entities — because a lazy proxy that reaches Jackson either throws `LazyInitializationException`
or triggers surprise N+1 selects. `@Valid` on every `@RequestBody`; `@Validated` + method-level
constraints on path/query params (throws `ConstraintViolationException`, handle it too).

**Errors are `ProblemDetail` (RFC 9457), from one place.** Boot 4 enables
`spring.mvc.problemdetails.enabled` by default, so its own MVC exceptions (404/405/415) already
render as `application/problem+json`. Your domain exceptions need one `@RestControllerAdvice`
extending `ResponseEntityExceptionHandler`:

```java
@RestControllerAdvice
class ApiExceptionHandler extends ResponseEntityExceptionHandler {
    @ExceptionHandler(OrderNotFoundException.class)
    ProblemDetail handleNotFound(OrderNotFoundException ex) {
        ProblemDetail p = ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, ex.getMessage());
        p.setType(URI.create("https://api.example.com/problems/order-not-found"));
        p.setTitle("Order not found");
        p.setProperty("orderId", ex.orderId());   // RFC 9457 extension member
        return p;
    }
}
```

`type` is the stable contract clients branch on — never leave it `about:blank` for a
domain-specific failure. `detail` is prose and may change; `type` may not. Override
`handleMethodArgumentNotValid` to attach field errors as an `errors` extension array so 400s are
uniform across every endpoint. Never: leak stack traces into `detail`, return 200 with an
`{"error": ...}` body, or catch-and-rethrow as bare `RuntimeException` (loses the status mapping).

**Versioning is a Spring Framework 7 built-in**, not a forked `/v2/` controller tree:

```java
@Override
public void configureApiVersioning(ApiVersionConfigurer configurer) {
    configurer.useRequestHeader("X-API-Version")   // or usePathSegment/useQueryParam/useMediaTypeParameter
              .addSupportedVersions("1.0", "1.1")
              .setDefaultVersion("1.0");
}
```

Declare `version` only on mappings whose contract actually changed — most stay unversioned.
Unsupported version → 400 `InvalidApiVersionException`; deprecate with
`StandardApiVersionDeprecationHandler`, which emits `Deprecation`/`Sunset`/`Link` headers instead
of a hard break. Pair with springdoc-openapi for the `/v3/api-docs` document — it derives schema
constraints from your DTOs' Bean Validation annotations, so accurate DTOs are an accurate spec for
free; diff the generated spec in review to catch accidental breaking changes.

**Page every collection.** `Page<Dto>` in, `Pageable` out — an unbounded `List` is a full-table
scan waiting for the table to grow.
