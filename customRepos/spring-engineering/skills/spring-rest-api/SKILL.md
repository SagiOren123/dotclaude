---
name: spring-rest-api
description: Write a Spring MVC REST controller and its request/response types to a consistent standard — thin controllers, @Valid Jakarta validation, DTO records, pagination, RFC 9457 ProblemDetail error handling in one @RestControllerAdvice, built-in API versioning (Spring Framework 7), and OpenAPI. Use when asked to write, add, or change a REST endpoint, controller, request or response DTO, input validation, HTTP error handling, or API versioning in Spring Boot.
---

# Spring REST API

Produces a thin controller and the types around it: binds and validates the request, delegates to a service, maps the result to a DTO. Errors become `ProblemDetail` in one advice; collections are paged; versions use the framework's strategy.

The rules are in `~/gitClones/dotclaude/customRepos/spring-engineering/CLAUDE.md`. This skill is how to apply them to the web layer.

## Start here

1. **The controller does four things:** bind, validate, delegate, map. If it holds a business rule, that rule belongs in a service.
2. **Request and response types are `record`s**, never entities. `@Valid` on every `@RequestBody`.
3. **Throw; let the advice answer.** A domain exception leaves the controller untouched, and one `@RestControllerAdvice` turns it into a `ProblemDetail`. See `references/problem-details.md`.
4. **Page every collection.** Return `Page<Dto>`; accept a `Pageable`. An unbounded `List` is a full-table scan with a schedule.
5. **Check `anti-patterns.md`**, then run `checklist.md`.

## References

| File | Covers |
|---|---|
| `references/controllers-validation.md` | Controller shape, `ResponseEntity` vs `@ResponseStatus`, `@Valid`, `Pageable`, DTO mapping |
| `references/problem-details.md` | RFC 9457 `ProblemDetail`, the single `@RestControllerAdvice`, validation-error bodies |
| `references/api-versioning.md` | Framework 7 built-in versioning, and OpenAPI via springdoc |

## The three most often broken

**Returning entities instead of DTOs.** A `@RestController` that returns a JPA entity serializes lazy associations (N+1 or `LazyInitializationException` at the Jackson boundary) and leaks every column you add later. Map to a `record` inside the transaction. `references/controllers-validation.md`.

**`try`/`catch` in the controller instead of an advice.** Per-endpoint error handling drifts: two endpoints return different shapes for the same failure. Throw, and let one `@RestControllerAdvice` produce `application/problem+json`. `references/problem-details.md`.

**Unbounded collections.** `GET /orders` returning `List<Order>` is a full-table scan waiting for the table to grow. Accept `Pageable`, return `Page`. The default page size is a deliberate cap, not a suggestion.

## Verify

```bash
./mvnw -q test                     # slice tests green
curl -s localhost:8080/actuator/health

# a validation failure returns problem+json, not a stack trace or an empty 500
curl -s -i -X POST localhost:8080/orders -H 'Content-Type: application/json' -d '{}' \
  | grep -i 'application/problem+json'
```

A controller is done when: bodies are validated, the happy path returns a DTO with the right status, every failure path returns a `ProblemDetail`, and collection endpoints are paged.
