# Type-Level Testing

The contract of a generic, a utility type, or a schema-inferred type **is a type**. Test it as a type.
Sources: Vitest `expectTypeOf` docs (<https://vitest.dev/api/expect-typeof>) and "Testing Types" guide
(<https://vitest.dev/guide/testing-types>), `expect-type` (<https://github.com/mmkal/expect-type>),
`tsd` (<https://github.com/tsdjs/tsd>). Versions as of October 2026: Vitest 5.x, `expect-type` 1.x,
`tsd` 0.33.

## Two layers

| Layer | Asks | Tool |
|---|---|---|
| Runtime | "Does this code produce the right value?" | Vitest `expect` ([runtime-tests.md](runtime-tests.md)) |
| Type | "Does this code produce the right *type*, and reject misuse?" | `expectTypeOf`, `@ts-expect-error` |

Type-level tests matter most where the *output is a type*: generics, utility/derived types, overloads,
schema-inferred types. For those a value test tells you almost nothing — the contract is the type.

## Which checker runs them

`expectTypeOf` does nothing at runtime; only a type-checker reading the file can fail it. `vitest run`
never does, and `vitest --typecheck` checks only `*.test-d.ts` files by default. A wrong `expectTypeOf`
in a `.test.ts` therefore passes `vitest run --typecheck` and fails only `tsc`. Pick one:

- **`tsc --noEmit` covers the test files** (the default here — the tsconfig `include` reaches `tests/`
  or the co-located `*.test.ts`), or
- **type tests live in `*.test-d.ts`** and CI runs `vitest --typecheck`.

## `expectTypeOf` — the default

Ships with Vitest, co-locates with runtime tests, and reads like `expect`:

```ts
import { expectTypeOf } from 'vitest';

expectTypeOf(value).toEqualTypeOf<Expected>();   // exact match (invariant, both directions)
expectTypeOf(value).toExtend<Base>();            // assignable-to (looser)
expectTypeOf(fn).parameter(0).toEqualTypeOf<string>();
expectTypeOf(fn).returns.toEqualTypeOf<number>();
expectTypeOf<Role>().toEqualTypeOf<'admin' | 'editor' | 'viewer'>();
```

Key matchers: `toEqualTypeOf` (exact), `toExtend` (assignable), `.parameter(n)`, `.returns`,
`.resolves` (unwrap a Promise), `.items` (array element), `.toBeString()/.toBeNever()/.toBeAny()` and
their `.not` forms.

**`toEqualTypeOf` vs `toExtend`:** `toEqualTypeOf` is exact and mutual — use it for "the type is
*exactly* this." `toExtend` only checks one-way assignability — weaker, and it will pass for a
type that is wider than you meant. Prefer `toEqualTypeOf` unless you specifically mean "assignable to."
(`toMatchTypeOf` is the older name for `toExtend`, deprecated in `expect-type` 1.x — use `toExtend`.)

## `@ts-expect-error` — testing rejection

Half of a type's contract is what it *forbids*. `@ts-expect-error` asserts the next line is a type
error, and fails the build if it ever compiles — so it is a real, self-cleaning assertion:

```ts
// Never called: tsc checks these lines, nothing executes them.
function _typeRejections() {
  // @ts-expect-error — role must be one of the union members
  setRole('superuser');

  // @ts-expect-error — cannot call with a number
  parseId(42);
}
```

`@ts-expect-error` suppresses only the type error. At top level of a test file the bad call would also
run when the file loads.

If a refactor accidentally widens the parameter and `'superuser'` becomes legal, this line stops
erroring and `@ts-expect-error` turns red. That is the test doing its job.

It is satisfied by *any* error on the next line — a typo'd or renamed function passes too. Keep one
call per directive, whose only possible error is the one its reason names.

## The `any` trap

`any` is assignable to every type, so an assignability matcher passes against it:

```ts
const x: any = 1;
expectTypeOf(x).toExtend<string>();       // PASSES — and tests nothing
expectTypeOf(x).toEqualTypeOf<string>();  // fails: exact matchers and .toBe*() reject `any`
```

Wherever `any` could leak (an untyped dependency, a generic that might collapse to `any`), use exact
matchers and assert against it explicitly:

```ts
expectTypeOf(result).not.toBeAny();
expectTypeOf(result).toEqualTypeOf<User>();
```

A green type suite over `any` values is false confidence — this is the first thing to check when
type tests "pass but the types are clearly wrong."

## When to use `tsd` or `expect-type` instead

- **`tsd`** — purpose-built for testing a **published package's `.d.ts`**. Run it in CI on the built
  types to catch a broken public API before release. Uses `expectType`/`expectError` in `*.test-d.ts`
  files.
- **`expect-type`** — the standalone library `expectTypeOf` is based on; use it when you want type
  assertions **without** Vitest (e.g. a plain `tsc`-checked file).

For app code with Vitest already present, `expectTypeOf` is the least-friction choice. Reserve `tsd`
for library release gating.
