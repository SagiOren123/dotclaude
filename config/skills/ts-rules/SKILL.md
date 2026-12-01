---
name: ts-rules
description: "Non-negotiables for any TypeScript code: types and unions, generics and derived types, satisfies/as/annotations, tsconfig, Oxlint, Vitest and expectTypeOf, and Handbook/TSConfig lookups. Load before writing, changing, fixing, or reviewing it, including a snippet in a chat answer."
---

# TypeScript Engineering

Non-negotiable means you never drop one of these rules on your own judgement. Where the project's own config, its CLAUDE.md, or the user says otherwise, follow that and name the rule you are departing from.

**Scope: TypeScript 7+, its type system, and its standard toolchain.** When the code is framework typing (React/JSX), plain JavaScript, or generated output, say so and apply only the rules that still hold.

Each section links its part of [reference.md](reference.md), which holds the reasons and worked examples; read that part when a case is borderline or a rule's reason is unclear. Before stating a flag's default or a language rule as fact, check it against [Sources](reference/sources.md).

## Types

[reference: Types](reference/types.md)

- **`any` is a bug you have not diagnosed yet.** It disables checking for everything it touches and spreads silently. At an untyped edge use **`unknown`** and narrow; a deliberate `any` carries a comment saying why.
- **Infer by default; annotate at boundaries**: function parameters, public return types, and exported values, the contracts other code binds to. A local assigned once is left to inference.
- **Model so illegal states are unrepresentable**: one discriminated union instead of booleans that can contradict each other. A `never` check guards every switch that must handle each member. Build the shape so the bad value cannot be written (`[T, ...T[]]` for non-empty, start plus duration so the end never precedes the start), and strengthen a type only where the loose one forces a `!`, a cast, or a "never happens" throw ([constructive types](reference/types.md#constructive-types)).
- **Narrow, don't assert.** `typeof`/`in`/`instanceof`/a discriminant/a type predicate keep the check; `as` past a union skips it. A type predicate must check everything its `x is T` claims: one that lies is worse than `as`, because the name says the value is safe.
- **An index access is `T | undefined`** under `noUncheckedIndexedAccess`: handle the `undefined` at every array and record access, never with a bare `!`.
- **Nominal IDs are brands** (`Brand<string, 'UserId'>`) where the same runtime type must not mix, with the separation proven by `@ts-expect-error`.
- **`interface` for object shapes that may be extended or implemented; `type` for unions, intersections, tuples, and mapped/conditional types.** One declaration per concept.
- **A type alias never includes `| undefined` or `| null`**: add it where the type is used (`getLatte(): Coffee | undefined`), so each absence is visible at the signature that produces it.
- **An object of unknown shape is `Record<string, unknown>`**; `{}` means "any non-nullish value".

## Errors and values

Rust's defaults, written into the types. [reference: Errors and values](reference/errors-and-values.md), [result.ts](reference/templates.md#resultts)

- **Expected failure is a value.** It returns `Result<T, E>`, in application code as well as libraries, with `E` a closed union of tagged errors. `throw` is for bugs only. Propagate with an early `if (!r.ok) return r`.
- **Every `Result` and `Promise` is used**: matched, returned, or `void`ed with a comment.
- **A third-party throw is converted at the call site**, in a `try` around that one call, not around the function.
- **Parse, don't validate.** Untrusted input is parsed once, at the boundary, into domain types and brands; a brand is created only by its parse function. Past the boundary, nothing re-checks. Untrusted keys are looked up with `Map` or `Object.hasOwn`.
- **Numbers from outside are checked.** Match a digit string with a pattern, convert with `Number(s)`, then check `Number.isSafeInteger` and the range; never `+s` or `parseInt`. Use `bigint` once a value can pass 2^53.
- **Key order is not input order.** `Object.keys`, `Object.entries` and `for…in` list integer-like keys first. Where order matters, recover it from the source text or keep an array of entries ([why](reference/errors-and-values.md#key-order-from-outside)).
- **Borrow arguments, return new values.** A function never mutates what it was given, and a state change that changes nothing returns the same object. Parameters and fields are `readonly`.
- **A literal union picks behaviour, not a `boolean` flag**: `mode: 'overwrite' | 'append'`.
- **One absent value: `undefined`.** `null` only where an external format forces it, converted at the boundary.

## Generics and derived types

[reference: Generics and derived types](reference/generics-and-derived-types.md)

- **A type parameter must relate two positions.** If deleting `<T>` leaves the signature saying the same thing, delete it. Constrain with `extends` to the real requirement, never `Function`, `any`, or `object` standing in for a shape, and let inference fill it.
- **A generic helper returns the caller's type** (`F`, `T`), never `any`.
- **Derive, do not restate.** A type computable from a value or another type (`keyof`, `typeof`, indexed access, `ReturnType`, `Awaited`) has one source of truth. Decouple on purpose only where one side is a contract that must not move.
- **A utility type before a hand-written transform.** `Pick`/`Omit`/`Partial`/`Record`/`Exclude` first; a custom mapped or conditional type only for the shape none covers, with a one-line comment. `Omit` does not check its keys: spell-check each, or use `Pick`.
- **Distribution is intentional.** A conditional over a naked type parameter distributes over a union; write `[T] extends [U]` where it must not.

## Assertions

[reference: Assertions](reference/assertions.md)

- **Annotate, then `satisfies`, then `as` — stop at the first that works.** Annotate when the value should just *be* `T`, including a `let` you reassign and an empty seed; `satisfies` only when you use the narrow inferred type afterwards (literal keys, exact members); `as const satisfies` for a frozen table that must match a shape.
- **`as` and the non-null `!` are escape hatches.** Every use carries a comment saying why you know better. **Never `as any`**; `as unknown as T` only at a genuinely unsound boundary you name.
- **`@ts-expect-error` only in tests**, for a rejection case, with a reason. In source, fix the type, or cast one expression with `as` and a comment (a dependency's wrong types: link the upstream issue): the directive hides every error on its line. Never `@ts-ignore` or `@ts-nocheck`.
- **Name a confusing error, then fix its cause** (excess property check, type vs value; [names](reference/types.md#the-weird-parts)): change the type or the key, never cast past it.

## Config and modules

- **A new tsconfig starts from the TS 7 base** in [reference: Config and modules](reference/config-and-modules.md#the-base), and any config change passes its [Verify](reference/config-and-modules.md#verify) step. That section also owns `module` and emit, and the options TS 7 rejects.
- **`types` defaults to `[]`.** "Cannot find name 'process'" with `@types/node` installed means the tsconfig lacks `"types": ["node"]`.
- **Never weaken a strict flag to clear errors.** Fix the code; where it can't be fixed, the [Assertions](#assertions) rules decide the escape hatch.
- **ES module syntax only, with named exports** (`export default` only where a tool requires it; [why](reference/config-and-modules.md#es-module-syntax-only)).

## Typed libraries (schema, codec, builder)

A library whose *callers* depend on the types it infers has a stricter bar: a precise `Infer<S>`, optional keys as `?:`, brands earned by validation, structured `ParseResult` errors, type-level tests, and a navigable source layout. [reference: Typed libraries](reference/typed-libraries.md) owns it, and its [Done when](reference/typed-libraries.md#done-when) list is the done-check.

## Testing

[reference: Testing](reference/testing.md), [example.test.ts](reference/templates.md#exampletestts). What makes any test good is the `tdd` skill's.

- **Type-level assertions are part of the suite** wherever the product is a type (generics, derived and utility types, overloads, schema-inferred types): `expectTypeOf` for what it accepts, `@ts-expect-error` for what it rejects. A public type change breaks a test, not a consumer.
- **`tsc` must see the tests.** `expectTypeOf` does nothing at runtime, and `vitest --typecheck` skips `.test.ts` files by default — include the tests in the type-check ([why](reference/testing.md#which-checker-runs-them)).
- **Exact matchers; never `toExtend` on a possible `any`.** `toExtend` passes against `any`; `toEqualTypeOf` and `.toBe*()` reject it. Guard with `.not.toBeAny()` where `any` could leak. When an exact match fails only because the result is an intersection, use `.branded.toEqualTypeOf`.
- **Rejection cases sit in a never-called function**, one call per `@ts-expect-error`, each with a reason: `tsc` checks them, nothing runs them.
- **An expected failure is tested through the returned `Err`**; `toThrow` and `rejects` only on a bug path.
- **`fast-check`** where a property holds across an input space: round-trips, invariants, agreement with a slow oracle (`fc.assert(fc.property(…))`).

## Gate

These must pass:

```bash
tsc --noEmit        # strict config, covering src and tests; proves every expectTypeOf and @ts-expect-error
# Type-aware lints tsc lacks (floating promises, await on a non-promise). Needs the oxlint-tsgolint
# release for the project's TS version (`@7` for TS 7). Findings are warnings: --deny-warnings fails them.
oxlint --type-aware --deny-warnings
vitest run          # runtime tests
```

Use the project's own scripts when it has them (`npm run typecheck`, a linter), on the same paths. A snippet in a chat answer has no project: when you can, type-check it in a scratch file under the base config; check it against the rules either way.

## Review

For someone else's TypeScript, or your own diff before calling it done:

1. Grep the diff for `as ` (other than `as const`), the non-null `!`, `@ts-`, `any`, and `{}` used as a type. Each hit is gone, or carries a comment that justifies it.
2. Walk every rule in each section the diff touches. Each finding names the rule and the line.

Done when every grep hit is resolved, every touched section has been walked, and, for your own change, the Gate passes.
