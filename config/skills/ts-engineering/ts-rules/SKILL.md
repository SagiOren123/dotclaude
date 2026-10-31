---
name: ts-rules
description: "Non-negotiables for any TypeScript code: types and unions, generics and derived types, satisfies/as/annotations, tsconfig, Oxlint, Vitest and expectTypeOf, and Handbook/TSConfig lookups. Load before writing, changing, fixing, or reviewing it, including a snippet in a chat answer."
---

# TypeScript Engineering

Non-negotiables for any TypeScript code. These are defaults, not overrides: where the project's own config, its CLAUDE.md, or the user says otherwise, follow them and name the rule you are departing from.

**Scope: the TypeScript language, its type system, and its standard toolchain.** Framework typing
(React/JSX) is out of scope; these rules are language-core and framework-agnostic — as true in a Node
service, a CLI, a library, or a browser app.

## Baseline

- **TypeScript 7.0+**, the native Go port. It rejects `baseUrl` and `moduleResolution: node10`
  ([replacements](references/anti-patterns.md#rejected-options)).
- **`strict: true` is mandatory, and set explicitly.** It is the default; write it anyway
  so the config says what it relies on. Also turn on the flags `strict` does *not* include:
  `noUncheckedIndexedAccess`, `noImplicitOverride`, `noImplicitReturns`, `noFallthroughCasesInSwitch`.
- **`any` is a bug you have not diagnosed yet.** It disables checking for everything it touches and
  spreads silently. At an untyped boundary use **`unknown`** and narrow. `noImplicitAny` makes the
  accidental `any` a compile error; an explicit one needs a comment saying why.
- **The type checker is the test that runs on every keystroke.** Trust it. When you reach for `as` to
  make an error go away, you are turning it off — see Assertions.

## Types

- **Infer by default; annotate at boundaries.** Annotate **function parameters**, **public return
  types**, and **exported values** — the contracts other code binds to. Annotating a local you
  immediately assign is noise the inference already covers.
- **Model so illegal states are unrepresentable.** One discriminated union (`{ status: 'loading' }
  | { status: 'error'; error: E } | { status: 'ok'; data: D }`) beats four booleans that can
  contradict each other. Guard exhaustiveness with a `never` check.
- **Narrow, don't assert.** `typeof`/`in`/`instanceof`/a discriminant/a type predicate keep the check;
  `as` past a union skips it.
- **`interface` for object shapes that may be extended or implemented; `type` for unions,
  intersections, tuples, and mapped/conditional types.** One declaration per concept.

## Errors and values

Rust's defaults, written into the types.
[references/errors-and-values.md](references/errors-and-values.md) owns the detail.

- **Expected failure is a value.** It returns `Result<T, E>` ([templates/result.ts](templates/result.ts)),
  with `E` a closed union of tagged errors. `throw` is for bugs only. Propagate with an early
  `if (!r.ok) return r`, and use every `Result` you get.
- **Parse, don't validate.** Untrusted input is parsed once, at the boundary, into domain types and
  brands. Past the boundary, nothing re-checks.
- **Borrow arguments, return new values.** A function never mutates what it was given. Parameters
  and fields are `readonly`.

## Generics and derived types

- **A type parameter must relate two positions.** If deleting `<T>` leaves the signature saying the
  same thing, delete it. Constrain with `extends` to the real requirement and let inference fill it.
- **Derive, do not restate.** A type computable from a value or another type (`keyof`, `typeof`,
  indexed access, `ReturnType`, `Awaited`) has one source of truth. Decouple on purpose only where one
  side is a contract that must not move.
- **A utility type before a hand-written transform.** `Pick`/`Omit`/`Partial`/`Record`/`Exclude` first;
  a custom mapped or conditional type only for the shape none covers, with a one-line comment.

## Assertions

- **Annotate, then `satisfies`, then `as` — stop at the first that works.** Annotate when the value
  should just *be* `T`; `satisfies` only when you also need the narrow inferred type (literal keys,
  exact members); `as const satisfies` for a frozen table that must match a shape.
- **`as` and the non-null `!` are escape hatches.** Every use needs a comment saying why you know
  better. **Never `as any`**, and `as unknown as T` only at a genuinely unsound boundary you name. `as`
  validates nothing: untrusted input is `unknown` plus a schema.
- **`@ts-expect-error` with a reason, never bare `@ts-ignore`, never `@ts-nocheck`.** `@ts-expect-error`
  fails the build the day the error disappears, so it cannot rot.

## Config

- **Start from the small explicit base** in [references/tsconfig.md](references/tsconfig.md), not
  `tsc --init`. Never weaken a strict flag to clear errors.
- **Set `module` explicitly** — `nodenext` when Node runs the output, `preserve` when a bundler does.
- **`verbatimModuleSyntax` and `isolatedModules` on**, so `import type` is explicit and any
  single-file transpiler agrees with `tsc`. `erasableSyntaxOnly` when the runtime only strips types.
- **ES module syntax only.** Named exports (`export default` only where a tool requires it); no
  `namespace`, `import = require()`, or `/// <reference path>` in new code
  ([why](references/modules.md#es-module-syntax-only)).
- **List ambient types.** `types` defaults to `[]`: a Node project needs `"types": ["node"]`.

## Typed libraries (schema, codec, builder)

A library whose *callers* depend on the types it infers has a stricter bar: a working `Infer<S>`,
optional keys as `?:`, brands, structured `ParseResult` errors, and type-level tests.
[references/typed-library.md](references/typed-library.md) owns it.

## Testing

- **Type-level assertions are part of the suite.** `expectTypeOf` and `@ts-expect-error` test the types
  the way `expect` tests the values; a public type change should break a test, not a consumer.
- **`tsc` must see the tests.** `expectTypeOf` does nothing at runtime, and `vitest --typecheck` skips
  `.test.ts` files by default — include the tests in the type-check
  ([type-tests.md](references/type-tests.md#which-checker-runs-them)).
- **Exact matchers; never `toExtend` on a possible `any`.** `toExtend` passes against `any`;
  `toEqualTypeOf` and `.toBe*()` reject it. Guard with `.not.toBeAny()` where `any` could leak, and
  assert the rejected cases too.

## Gate

A change is done when it clears [references/review.md](references/review.md) for the sections it touches
and these pass:

```bash
tsc --noEmit        # strict config, covering src and tests; proves every expectTypeOf and @ts-expect-error
# Type-aware lints tsc lacks (floating promises, await on a non-promise). Needs the oxlint-tsgolint
# release for the project's TS version (`@7` for TS 7). Findings are warnings: --deny-warnings fails them.
oxlint --type-aware --deny-warnings
vitest run          # runtime tests
```

Use the project's own scripts when it has them (`npm run typecheck`, a linter), on the same paths. A
config change also passes the Verify step in [references/tsconfig.md](references/tsconfig.md#verify). A
snippet in a chat answer has no project: when you can, type-check it in a scratch file under the base
config; walk review.md either way.

## Where things live

| Task | Read |
|---|---|
| Review, audit, or fix TypeScript; the done-check for your own | [references/review.md](references/review.md) |
| Bugs that type-check and read as correct | [references/anti-patterns.md](references/anti-patterns.md) |
| Annotate vs infer, `any` vs `unknown`, brands, `void`, literal widening | [references/annotations-and-inference.md](references/annotations-and-inference.md) |
| Unions, literals, every narrowing form, discriminated unions, `never` | [references/unions-and-narrowing.md](references/unions-and-narrowing.md) |
| `interface` vs `type`, `extends` vs `&`, index signatures, `readonly` | [references/objects-and-interfaces.md](references/objects-and-interfaces.md) |
| Built-in utility types, their definitions and sharp edges | [references/utility-types.md](references/utility-types.md) |
| Generic functions and types, constraints, over-generic APIs | [references/generics.md](references/generics.md) |
| `keyof`, `typeof`, indexed access, `ReturnType`; deriving vs decoupling | [references/deriving.md](references/deriving.md) |
| Mapped, conditional, `infer`, distributivity, template-literal types | [references/mapped-and-conditional.md](references/mapped-and-conditional.md) |
| `Result` vs `throw`, parsing untrusted input, external numbers, `bigint`, no argument mutation, flag args, `null` | [references/errors-and-values.md](references/errors-and-values.md), [templates/result.ts](templates/result.ts) |
| A typed library: `InferShape`, brands, `ParseResult`, source layout | [references/typed-library.md](references/typed-library.md), [templates/result.ts](templates/result.ts) |
| Annotation vs `satisfies` vs `as`, `!`, `as const` | [references/satisfies-vs-as.md](references/satisfies-vs-as.md) |
| `@ts-expect-error` vs `@ts-ignore`, when suppressing is legitimate | [references/error-suppression.md](references/error-suppression.md) |
| Excess property checks, evolving `any`, `{}`, type vs value worlds, `this` | [references/the-weird-parts.md](references/the-weird-parts.md) |
| New `tsconfig`: the base, situational blocks, emit, multiple configs | [references/tsconfig.md](references/tsconfig.md) |
| What `strict` includes and omits, and each extra flag | [references/strictness.md](references/strictness.md) |
| `module`/`moduleResolution`, `verbatimModuleSyntax`, `erasableSyntaxOnly` | [references/modules.md](references/modules.md) |
| `expectTypeOf`, `@ts-expect-error` as an assertion, `tsd`, the `any` trap | [references/type-tests.md](references/type-tests.md), [templates/example.test.ts](templates/example.test.ts) |
| Vitest runtime tests: AAA, naming, error branches | [references/runtime-tests.md](references/runtime-tests.md) |
| Which source owns which question, and checking a claim before stating it | [references/standards/sources.md](references/standards/sources.md) |
| Where each language feature is defined in the Handbook | [references/standards/handbook.md](references/standards/handbook.md) |
| *Total TypeScript* chapter → concept index | [references/standards/total-typescript.md](references/standards/total-typescript.md) |
