# Tests

Sources: Vitest `expectTypeOf` docs (<https://vitest.dev/api/expect-typeof>) and "Testing
Types" guide (<https://vitest.dev/guide/testing-types>), `expect-type`
(<https://github.com/mmkal/expect-type>), `tsd` (<https://github.com/tsdjs/tsd>). Versions as of
October 2026: Vitest 5.x, `expect-type` 1.x, `tsd` 0.33.

## Two layers

| Layer | Asks | Tool |
|---|---|---|
| Runtime | "Does this code produce the right value?" | Vitest `expect` |
| Type | "Does this code produce the right *type*, and reject misuse?" | `expectTypeOf`, `@ts-expect-error` |

Where the *output is a type*, the runtime value is often unchanged, so a value test alone lets the
refactor that breaks the type ship silently:

```ts
test('Pretty type works', () => {
  expect(prettify({ a: 1 })).toEqual({ a: 1 }); // runtime identity — says nothing about the type
});
```

Test one module at both layers in the same file ([../templates/example.test.ts](../templates/example.test.ts)).
Assert the type at the boundary a consumer uses, not a mapped type's intermediate shape, so internal
refactors that keep behaviour don't break the test.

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

Also: `.resolves` (unwrap a Promise), `.items` (array element), `.toBeString()/.toBeNever()/.toBeAny()`
and their `.not` forms. `toMatchTypeOf` is the deprecated name for `toExtend` (`expect-type` 1.x);
write `toExtend`.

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

A green type suite over `any` values is false confidence — this is the first thing to check when type
tests "pass but the types are clearly wrong."

A matcher so wide nothing could violate it proves nothing either: `expectTypeOf(x).toExtend<unknown>()`
passes for every `x`. Assert the exact type, then break the type once and watch the test go red.

## Rejection tests

Half of a type's contract is what it *forbids*. `@ts-expect-error` asserts the next line is a type
error, and fails the build if it ever compiles — a real, self-cleaning assertion:

```ts
// Never called: tsc checks these lines, nothing executes them.
function _typeRejections() {
  // @ts-expect-error — role must be one of the union members
  setRole('superuser');

  // @ts-expect-error — cannot call with a number
  parseId(42);
}
```

`@ts-expect-error` suppresses only the type error. At the top level of a test file the bad call would
also run when the file loads.

If a refactor accidentally widens the parameter and `'superuser'` becomes legal, this line stops
erroring and `@ts-expect-error` turns red. That is the test doing its job: update the test, never
switch to `@ts-ignore`.

It is satisfied by *any* error on the next line — a typo'd or renamed function passes too. Keep one
call per directive, whose only possible error is the one its reason names.

## Runtime tests in Vitest

Typed code still has runtime branches the types don't verify — an empty array, an `Err`, a guard that
throws on a bug. Cover them. An expected failure is a `Result`
([errors-and-values.md](errors-and-values.md)), so its test asserts the returned error:

```ts
import { test, expect } from 'vitest';

test('returns not_found when the id is missing', () => {
  expect(findUser(users, 'u_404')).toEqual({ ok: false, error: { kind: 'not_found', id: 'u_404' } });
});

test('returns an io error when the network fails', async () => {
  expect(await load('/missing')).toMatchObject({ ok: false, error: { kind: 'io' } });
});

test('throws on an impossible status', () => {
  expect(() => render({ status: 'bogus' } as never)).toThrow(); // an impossible value, to hit the runtime guard
});
```

`toThrow` and `rejects` are for bug paths only. The `as never` is deliberate: it feeds an impossible
value to reach the runtime guard, and only in the test.

## `tsd` and `expect-type`

- **`tsd`** — purpose-built for testing a **published package's `.d.ts`**. Run it in CI on the built
  types to catch a broken public API before release. Uses `expectType`/`expectError` in `*.test-d.ts`
  files.
- **`expect-type`** — the standalone library `expectTypeOf` is based on; use it when you want type
  assertions **without** Vitest (e.g. a plain `tsc`-checked file).
