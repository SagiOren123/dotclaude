# Type-Level Testing

The contract of a generic, a utility type, or a schema-inferred type **is a type**. Test it as a type.
Sources: Vitest `expectTypeOf` docs (<https://vitest.dev/api/expect-typeof>), `expect-type`
(<https://github.com/mmkal/expect-type>), `tsd` (<https://github.com/tsdjs/tsd>). Versions at
authoring time: Vitest 4.x, `expect-type` 1.x, `tsd` 0.33.

## `expectTypeOf` — the default

Ships with Vitest, co-locates with runtime tests, and is checked by the type-checker (no runtime cost —
the assertions are erased). Reads like `expect`:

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
// @ts-expect-error — role must be one of the union members
setRole('superuser');

// @ts-expect-error — cannot call with a number
parseId(42);
```

If a refactor accidentally widens the parameter and `'superuser'` becomes legal, this line stops
erroring and `@ts-expect-error` turns red. That is the test doing its job.

## The `any` trap — the one mistake that voids every type test

`any` is assignable to and from everything, so **every** matcher passes against it:

```ts
const x: any = 1;
expectTypeOf(x).toEqualTypeOf<string>();  // PASSES — and tests nothing
```

Wherever `any` could leak (an untyped dependency, a generic that might collapse to `any`), assert
against it explicitly:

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
