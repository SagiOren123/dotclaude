# REST API Checklist

Run before calling an endpoint done.

## Controller

- [ ] `@RestController`, one constructor, dependencies `private final` — no `@Autowired` on fields
- [ ] No business logic in the controller; it binds, validates, delegates, maps
- [ ] No `try`/`catch` — failures throw and reach the `@RestControllerAdvice`
- [ ] Returns a DTO `record`, never a JPA entity
- [ ] Fixed status → `@ResponseStatus`; computed status or headers → `ResponseEntity`
- [ ] `POST` that creates returns `201` with a `Location` header

## Validation

- [ ] `@Valid` on every `@RequestBody`
- [ ] Constraints on the record components (`@NotBlank`, `@Positive`, `@Email`, `@Size`)
- [ ] Nested objects cascade with `@Valid` on the field
- [ ] Path/query constraints use `@Validated` on the class

## Errors

- [ ] Exactly one `@RestControllerAdvice`, extending `ResponseEntityExceptionHandler`
- [ ] Every failure returns `application/problem+json` (`ProblemDetail`)
- [ ] Each problem `type` is a stable URI, not `about:blank`
- [ ] Validation failures include the field errors as an extension member
- [ ] No stack trace, internal message, or secret in `detail`
- [ ] No 200-with-error-body; the status code carries the outcome

## Collections & versioning

- [ ] Collection endpoints accept `Pageable` and return `Page`/`Slice`
- [ ] Max page size is capped (`spring.data.web.pageable.max-page-size`)
- [ ] Versioning uses the built-in strategy (`version=` on mappings), not forked controllers
- [ ] Deprecated versions emit `Deprecation`/`Sunset`/`Link`, they don't break

## Docs

- [ ] springdoc present if a spec is required; DTOs and constraints carry the schema
- [ ] The generated OpenAPI is diffable in review
