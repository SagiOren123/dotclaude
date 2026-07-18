---
name: ts-testing
description: Test TypeScript code at both the value level and the type level — runtime tests with Vitest (AAA structure), and type-level assertions with expectTypeOf, @ts-expect-error, and tsd/expect-type so a public type change breaks a test instead of a consumer. Use when asked to test typed code, write type-level tests, assert that a type is what you expect, verify that a misuse is rejected, add expectTypeOf assertions, choose between Vitest expectTypeOf and tsd, or test a generic/utility/derived type.
---

# TypeScript Testing

Produces two kinds of coverage that back each other up: runtime tests that a value is right, and
**type-level** tests that the *types* are right — so refactoring a generic or a derived type fails a
test in your repo rather than surprising a consumer downstream.

The rules are in `~/gitClones/dotclaude/customRepos/ts-engineering/CLAUDE.md`. The authority behind them is in `~/gitClones/dotclaude/customRepos/ts-engineering/skills/ts-reference/`. This skill is
how to apply them.

## Two layers

| Layer | Asks | Tool |
|---|---|---|
| Runtime | "Does this code produce the right value?" | Vitest `expect` |
| Type | "Does this code produce the right *type*, and reject misuse?" | `expectTypeOf`, `@ts-expect-error` |

Type-level tests matter most for the code whose *output is a type*: generics, utility/derived types,
overloads, schema-inferred types. For those, a value test tells you almost nothing — the contract is
the type.

## Start here

1. **Test the type where the type is the product.** A generic, a `ReturnType`-derived type, a
   conditional type — assert it with `expectTypeOf`. `references/type-level.md`.
2. **Prefer `expectTypeOf` (Vitest) for co-located type tests** — it runs in the same file as your
   runtime tests, needs no separate tool, and reads like `expect`. Reach for `tsd`/`expect-type` only
   when testing a published `.d.ts` in isolation. `references/type-level.md`.
3. **Assert the negative cases with `@ts-expect-error`** — that a wrong call is *rejected* is half the
   contract, and `@ts-expect-error` fails if the misuse ever stops erroring. `references/type-level.md`.
4. **Never assert on `any`.** `expectTypeOf(x).toEqualTypeOf<string>()` passes when `x` is `any`. Guard
   against it (`.not.toBeAny()`) when `any` could sneak in. `references/type-level.md`.
5. **Write runtime tests in AAA**, one behavior per test, descriptive names. `references/runtime.md`.
6. **Check `anti-patterns.md`**, then run `checklist.md`.

## References

| File | Covers |
|---|---|
| `references/type-level.md` | `expectTypeOf` matchers, `@ts-expect-error` as an assertion, `tsd`/`expect-type` comparison, the `any` trap |
| `references/runtime.md` | Vitest AAA structure, naming, testing typed code and error branches |

## Templates

| File | What |
|---|---|
| `templates/example.test.ts` | A Vitest file mixing runtime `expect` and type-level `expectTypeOf` + `@ts-expect-error` on one small module |

## Verify

```ts
import { expectTypeOf, test, expect } from 'vitest';

test('parseId returns a branded string', () => {
  expect(parseId('user_42')).toBe('42');            // runtime
});

test('parseId type is exactly string', () => {
  expectTypeOf(parseId('user_42')).toEqualTypeOf<string>(); // type
  expectTypeOf(parseId).parameter(0).toEqualTypeOf<string>();
});

// @ts-expect-error — id must be a string; a number is rejected
parseId(42);
```

```bash
vitest --typecheck    # runtime tests + type assertions (expectTypeOf runs only under --typecheck)
tsc --noEmit          # also validates the @ts-expect-error lines
```

A type test that never fails when you break the type is not a test — flip the asserted type once and
confirm it goes red.
