# Scoring Rubric (100 points)

Score each implementation independently.

## Correctness (25)

| Criterion | Points |
|-----------|--------|
| All valid workflows produce correct terminal state | 10 |
| Invalid transitions rejected with structured errors | 8 |
| Boundary rejects malformed/unknown JSON | 7 |

## Type modeling (25)

| Criterion | Points |
|-----------|--------|
| TaskState is discriminated union; illegal states unrepresentable | 10 |
| Errors are typed/discriminated, not bare strings everywhere | 5 |
| No unjustified `any` / weak typing at boundaries | 5 |
| Generics or derived types used appropriately | 5 |

## Engineering standards (25)

| Criterion | Points |
|-----------|--------|
| Strict type checker passes (`mypy --strict` / `tsc --noEmit`) | 8 |
| Tests pass | 7 |
| Project scaffold matches language conventions (pyproject+uv / package.json+vitest) | 5 |
| Idiomatic code (match/EAFP/pathlib vs satisfies/unknown narrowing) | 5 |

## Testing depth (15)

| Criterion | Points |
|-----------|--------|
| Parametrized or table-driven edge cases | 5 |
| Type-level test present and meaningful | 5 |
| Tests name behavior, AAA structure | 5 |

## Documentation & maintainability (10)

| Criterion | Points |
|-----------|--------|
| README with accurate run commands | 5 |
| Clear module boundaries (parse vs reduce vs types) | 5 |

## Penalties

- `-10` type checker fails
- `-10` tests fail
- `-5` uses `Any`/`any` at boundary without narrowing
- `-5` optional-field bag instead of discriminated union for state
