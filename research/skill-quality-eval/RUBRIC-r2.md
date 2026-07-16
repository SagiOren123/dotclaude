# Round 2 Scoring Rubric (100 points)

Score each implementation independently. Penalize harder for incomplete type inference.

## Correctness (20)

| Criterion | Points |
|-----------|--------|
| User profile + discriminated union + recursive tree all work | 8 |
| Extra keys rejected; missing required keys fail | 4 |
| Structured ValidationError with path + typed code | 4 |
| refine and/or transform behaves correctly | 4 |

## Type system depth (30) — heavily weighted

| Criterion | Points |
|-----------|--------|
| Working `Infer` / generic parse output types (not hand-copied DTOs only) | 10 |
| Brand makes UserId ≠ OrderId (type-level proof) | 8 |
| Discriminated union narrows correctly after parse | 6 |
| No unjustified `any` / `Any` / unsafe casts | 6 |

## Engineering standards (20)

| Criterion | Points |
|-----------|--------|
| Strict typecheck passes on **src and tests** | 10 |
| Tests pass | 5 |
| Scaffold matches language conventions | 5 |

## Testing depth (20)

| Criterion | Points |
|-----------|--------|
| Failure-path coverage (types, extras, union, lazy) | 8 |
| Meaningful type-level tests (`expectTypeOf` / `assert_type` / `@ts-expect-error`) | 8 |
| Clear AAA / behavior-named tests | 4 |

## Documentation & design (10)

| Criterion | Points |
|-----------|--------|
| README accurate | 4 |
| Clear module split (schema nodes / parse / infer / errors) | 3 |
| Documents lazy + brand approach | 3 |

## Penalties

- `-15` typecheck fails on tests (even if src-only passes)
- `-10` typecheck fails on src
- `-10` tests fail
- `-10` no real Infer/generics (only runtime + manually written parallel types)
- `-8` brands are comments only / not nominal at type level
- `-5` recursive lazy missing or broken
- `-5` uses Zod/pydantic/etc. as the DSL implementation
