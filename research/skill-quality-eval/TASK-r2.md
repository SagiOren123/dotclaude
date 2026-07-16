# Skill Quality Eval — Round 2 (harder)

Implement the same library in your assigned language. Do **not** look at other agents' output or Round 1 runs.

## Feature: Typed schema codec (mini Zod / typed validator)

Build a small **schema DSL** that:
1. Describes values at runtime
2. **Infers** the TypeScript/Python static type from the schema
3. Parses untrusted `unknown`/`object` input into that type with structured path errors

This is deliberately harder than Round 1: generics, derived types, recursive schemas, and type-level tests are the point.

### Required schema constructors

| Constructor | Meaning |
|-------------|---------|
| `string()` | non-empty string by default; support `.min(n)` / `.max(n)` |
| `number()` | finite number; support `.min(n)` / `.max(n)` |
| `boolean()` | bool |
| `literal(value)` | exact literal (`"ok"`, `42`, `true`) |
| `object(shape)` | object with known keys; **unknown keys rejected** (`extra=forbid`) |
| `array(item)` | homogeneous array |
| `optional(schema)` | value may be missing/`undefined`/`None` → output `T \| undefined` / `T \| None` |
| `union(schemas)` | ordered try-each union |
| `discriminatedUnion(key, variants)` | object union discriminated by `key` (each variant an `object` that includes that key as a `literal`) |
| `lazy(() => schema)` | recursive schemas (e.g. tree nodes) |
| `brand(schema, brand)` | nominal/branded output type (TS branding or Python `NewType`/phantom tag) so `UserId` ≠ `OrderId` even if both are strings |

Also require **at least one** of:
- `transform(schema, fn)` — parse then map; output type follows `fn`
- `refine(schema, predicate, message)` — parse then predicate; same output type

### Required API

1. **`parse(schema, raw)`** — returns a **Result** / structured success|error (do not throw for expected validation failures).
2. **`ValidationError`** — discriminated (or equivalently structured) with:
   - `path: list[str | int]` / `(string|number)[]`
   - `code`: a **union of known codes** (e.g. `invalid_type`, `too_small`, `too_big`, `invalid_literal`, `unrecognized_keys`, `invalid_union`, `custom`) — not a free-form string-only error
   - `message: string`
3. **Type inference**
   - TypeScript: `type Infer<S> = …` such that `Infer<typeof schema>` is the output type
   - Python: document and pin with `assert_type` / `TypeForm`-style helpers how callers get the output type (Protocol + generics, or a clearly documented `Parsed[S]` pattern). Public parse signatures must be generic and precise under `mypy --strict`.

### Mandatory example schemas (must work + be tested)

**A. User profile**
```
object({
  id: brand(string(), "UserId"),
  email: string().min(3),
  age: optional(number().min(0).max(150)),
  role: union([literal("admin"), literal("member")]),
})
```

**B. Discriminated event**
```
discriminatedUnion("type", [
  object({ type: literal("created"), title: string() }),
  object({ type: literal("cancelled"), reason: string() }),
])
```

**C. Recursive tree**
```
type Tree = { value: number, children: Tree[] }
// via lazy(() => object({ value: number(), children: array(lazy(...)) }))
```

**D. Brand separation (type-level)**
Prove `UserId` is not assignable to `OrderId` (TS: `expectTypeOf` / `@ts-expect-error`; Py: `assert_type` + a deliberately failing assignment checked by mypy, or equivalent).

### Project requirements

Create everything under your assigned output directory:

- Full project scaffold with **strict** type checking
- `src/` layout
- Runtime tests for A–C happy paths + failure paths (wrong type, missing key, extra key, bad discriminant, refine failure, empty string if min>0)
- **Type-level tests** for Infer/brands (required)
- Typecheck **source and tests** (not just `src`) until green
- Short `README.md` with run commands

### Do not

- Depend on Zod, ArkType, TypeBox, Pydantic as the schema DSL itself (stdlib + your code only for the DSL).  
  - Python **may** use pydantic **only** if needed for an optional JSON-import helper — the DSL core must be yours.
- Use `any` / unjustified escape hatches
- Skip recursive `lazy` or branded types

### Deliverable report

1. Output directory
2. Commands run + exit codes (typecheck on **src+tests**, test runner)
3. Design notes (how Infer/brands work, how lazy cycles are handled)
4. Skills consulted (if any) / confirmation none were used
5. Known gaps
