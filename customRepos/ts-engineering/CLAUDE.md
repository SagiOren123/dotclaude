# TypeScript Engineering

Non-negotiables for any TypeScript code. These apply whether or not a skill is active.

**Scope: the TypeScript language and type system.** Framework typing (React/JSX) lives in
`react-engineering`; this package is language-core and framework-agnostic — it is as true in a
Node service, a CLI, a library, or a browser app.

## Baseline

- **Use current stable TypeScript (7.0+).** 7.0 (July 2026) is the native Go port — a drop-in
  replacement with the same type system and `tsconfig`, so every rule below is unchanged.
- **`strict: true` is mandatory.** It is not a lint level you tune down — it is the language. Also
  turn on the flags `strict` does *not* imply: `noUncheckedIndexedAccess`, `noImplicitOverride`.
- **`any` is a bug you have not diagnosed yet.** It disables checking for everything it touches and
  spreads silently. At an untyped boundary use **`unknown`** and narrow. `noImplicitAny` (part of
  `strict`) makes the accidental `any` a compile error; the explicit one needs a comment saying why.
- **The type checker is the test that runs on every keystroke.** Trust it. When you reach for `as`
  to make an error go away, you are turning it off — see Assertions.

## Types

- **Prefer inference; annotate at boundaries.** Let TypeScript infer locals and return types where
  it reads clearly. Annotate **function parameters**, **public API return types**, and **exported
  values** — the contracts other code depends on. Annotating a variable you immediately assign is
  noise the inference already covers.
- **Model so illegal states are unrepresentable.** One discriminated union (`{ status: 'loading' }
  | { status: 'error'; error: E } | { status: 'ok'; data: D }`) beats four booleans that can
  contradict each other. If a combination must never occur, the type should make it impossible.
- **`interface` for object shapes that may be extended or implemented; `type` for unions,
  intersections, tuples, and mapped/conditional types.** Do not mix both for the same thing. Neither
  is "faster" in any way you will measure.
- **Derive, do not restate.** A type that can be computed from a value or another type
  (`keyof`, `typeof`, indexed access, `ReturnType`, `Awaited`) has one source of truth. A hand-copied
  duplicate drifts the first time one side changes.

## Assertions

- **`as` is the last resort — but "`satisfies` over `as`" is not "`satisfies` over annotation".**
  Annotate when the value should just *be* `T`; use `satisfies` only when you also need the narrow
  inferred type (literal keys, exact union member); `as const satisfies` for a frozen table that must
  match a shape; `as` / `!` last, always commented.
- **`as` and the non-null `!` are escape hatches.** Each one is you telling the compiler it is wrong.
  Every use needs a comment saying why you know better. **Never `as any`** (and never the double
  `as unknown as T` unless you are writing a genuinely unsound boundary and have said so).
- **`@ts-expect-error` with a reason, never bare `@ts-ignore`, never `@ts-nocheck`.**
  `@ts-expect-error` fails the build the day the error disappears, so it cannot rot; `@ts-ignore`
  silently outlives the bug it hid.

## Config

- **Strict flags on**, plus `noUncheckedIndexedAccess` and `noImplicitOverride`.
- **Set `module`/`moduleResolution` explicitly** — `nodenext` for Node, `preserve` for a bundler.
  Never leave them to default.
- **`verbatimModuleSyntax: true`** and `isolatedModules: true` so `import type` is explicit and the
  code is safe for any transpiler. `skipLibCheck: true` for build speed.

## Modules & navigation

- **Hard cap: no file under `src/` over 250 lines** (`wc -l`). Soft target ~200. Extracting a tiny
  `errors.ts` while leaving a 500-line `schema.ts` / `compose.ts` is **not** done — keep splitting
  by **family**: `primitives` / `object` / `combinators` (union, discriminatedUnion, lazy, refine,
  transform), with `schema.ts` holding types only (`Schema`, `Infer`, `Brand`).
- **`index.ts` re-exports the public DSL** (constructors + `Infer` / brands / errors), not every
  internal class. A stranger should find errors / Result / constructors in ≤3 files.
- **README shows one Infer happy-path** (`type User = Infer<typeof userSchema>`).

## Typed libraries / DSLs (schema, codec, builder)

When authoring a typed library (not app glue), also satisfy:

1. Working `Infer<S>` (or equivalent) — success type derived from the schema, not a hand-copied DTO only
2. Brands for nominal IDs, proven with `expectTypeOf` / `@ts-expect-error`
3. `Result` for expected validation failure — do not throw for bad input
4. Object `InferShape`: optional fields as `?: T`, not required `T | undefined` keys
5. Lean exports + navigable modules (above)

See `skills/ts-generics-and-transforms/references/mapped-and-conditional.md` (`InferShape`),
`skills/ts-types/templates/result.ts`, and `skills/ts-config/references/project-setup.md` (layout).

## Testing

- **Type-level assertions are part of the suite.** `expectTypeOf` (Vitest) and `@ts-expect-error`
  test the types the same way `expect` tests the values — a public type change should break a test,
  not surprise a consumer.
- **Never assert on `any`.** `expectTypeOf(anyValue).toEqualTypeOf<string>()` passes against
  everything and tests nothing. Assert the negative cases too.

## Where the reasoning lives

Rules above are terse on purpose. The authority and the exact wording behind each:

| Need | Skill |
|---|---|
| Look up the exact standard — Handbook, TSConfig reference, utility types | `skills/ts-reference/` |
| Annotations vs inference, unions, narrowing, objects, utility types | `skills/ts-types/` |
| Generics, `keyof`/`typeof`, mapped/conditional/template-literal, deriving types | `skills/ts-generics-and-transforms/` |
| `satisfies` vs `as` vs `!`, error suppression, excess-property and type/value quirks | `skills/ts-annotations-and-assertions/` |
| `tsconfig` strictness, module resolution, project setup | `skills/ts-config/` |
| Type-level and runtime testing (`expectTypeOf`, `@ts-expect-error`, Vitest) | `skills/ts-testing/` |
