# Error responses: RFC 9457 ProblemDetail

Source: RFC 9457 (Problem Details for HTTP APIs; obsoletes RFC 7807), Spring Framework
`org.springframework.http.ProblemDetail` and `ResponseEntityExceptionHandler`.

## One advice, one shape

Every error the API returns has the same media type (`application/problem+json`) and the same field
set. That consistency is the whole point; it dies the moment a controller writes its own error body.

```java
@RestControllerAdvice
class ApiExceptionHandler extends ResponseEntityExceptionHandler {

    @ExceptionHandler(OrderNotFoundException.class)
    ProblemDetail handleNotFound(OrderNotFoundException ex) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(
                HttpStatus.NOT_FOUND, ex.getMessage());
        problem.setType(URI.create("https://api.example.com/problems/order-not-found"));
        problem.setTitle("Order not found");
        problem.setProperty("orderId", ex.orderId());   // an RFC 9457 extension member
        return problem;
    }
}
```

Returning a `ProblemDetail` makes Spring emit `application/problem+json` automatically.

## The RFC 9457 members

| Member | Meaning |
|---|---|
| `type` | A URI identifying the problem *kind*. Stable; clients branch on it. Default `about:blank`. |
| `title` | Short, human-readable summary of the `type`. Constant per type. |
| `status` | The HTTP status code, repeated in the body. |
| `detail` | Human-readable explanation specific to *this* occurrence. |
| `instance` | A URI identifying this specific occurrence (e.g. `/orders/99`). |
| *extensions* | Any extra fields (`orderId`, `errors`) via `setProperty(...)`. |

Give each failure a real `type` URI, not `about:blank`. That URI is the API's stable contract for
"what went wrong"; the `detail` string is not — it is prose and will change.

## Validation failures

`ResponseEntityExceptionHandler` (which the advice extends) already converts
`MethodArgumentNotValidException` into a `ProblemDetail`. Override the hook to attach the field errors
as an extension member so clients can render them:

```java
@Override
protected ResponseEntity<Object> handleMethodArgumentNotValid(
        MethodArgumentNotValidException ex, HttpHeaders headers,
        HttpStatusCode status, WebRequest request) {

    ProblemDetail problem = ex.getBody();       // Spring's ProblemDetail, status 400
    List<Map<String, String>> errors = ex.getBindingResult().getFieldErrors().stream()
            .map(fe -> Map.of("field", fe.getField(), "message",
                    Objects.requireNonNullElse(fe.getDefaultMessage(), "invalid")))
            .toList();
    problem.setProperty("errors", errors);
    return handleExceptionInternal(ex, problem, headers, status, request);
}
```

`@Validated` on path/query params throws `ConstraintViolationException` instead — add an
`@ExceptionHandler` for it that returns a 400 `ProblemDetail` in the same shape.

## Framework exceptions

Spring's own MVC exceptions (404, 405, 415, …) also render as `ProblemDetail` when problem-details
support is enabled. Boot 4 turns this on; on Boot 3 set it explicitly:

```yaml
spring.mvc.problemdetails.enabled: true
```

## Never do this

- Do not leak stack traces or internal messages into `detail`. Log the exception server-side; return a
  stable, safe message.
- Do not return a 200 with an `{"error": ...}` body. The status code *is* part of the error contract.
- Do not catch and rethrow as `RuntimeException` — you lose the mapping to a specific status.
