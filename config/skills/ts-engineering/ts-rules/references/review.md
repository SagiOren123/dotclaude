# TypeScript review

The done-check for your own change and the checklist for reviewing someone else's. Commands that must
pass are the Gate in SKILL.md; this is what a passing checker can't see. Walk the sections the change
touches. Each item names its home in `references/` when the reasoning is longer than the line.

Start with a grep of the diff for `as `, `!`, `@ts-`, `any`, `{}`. Each hit is either gone or carries a
comment that justifies it.

## §1 Types

- [ ] **No `any`** — edges take `unknown` and narrow; a deliberate `any` has a comment. `annotations-and-inference.md`
- [ ] **Boundaries annotated** (params, public/exported returns, exported values); locals left to infer; no annotation that just repeats inference.
- [ ] **Illegal states unrepresentable** — contradictory booleans replaced by a discriminated union. `unions-and-narrowing.md`
- [ ] **Narrowed, not asserted** — `typeof`/`in`/`instanceof`/discriminant/predicate, no `as` past a check.
- [ ] **Exhaustiveness guarded** — a `never` check on every switch that must handle each member.
- [ ] **Nominal IDs branded** when the same runtime type must not mix (`Brand<string, 'UserId'>`), and the separation is proven with `@ts-expect-error`.
- [ ] **`interface` vs `type` chosen deliberately**, one declaration per concept. `objects-and-interfaces.md`
- [ ] **`noUncheckedIndexedAccess` `undefined` handled** at every index and record access — not silenced with `!`.
- [ ] **No `{}` as "an object"** — `Record<string, unknown>` or `unknown` instead. `the-weird-parts.md`

### Errors and values

`errors-and-values.md`

- [ ] **Expected failures returned as `Result<T, E>`**, not thrown, in app code as well as libraries; `E` a closed union of tagged errors; `throw` only on bug paths.
- [ ] **Every `Result` and `Promise` consumed** — matched, returned, or `void`ed with a comment.
- [ ] **Third-party throws converted at the call site** in a `try` around that one call, not a wide `try` around the function.
- [ ] **Untrusted input parsed once at the boundary** into domain types; invariant-carrying values are brands created only by their parse function; untrusted keys looked up via `Map` or `Object.hasOwn`.
- [ ] **External numbers checked** — `Number.isSafeInteger` plus range, digit strings matched by pattern, `bigint` where a value can pass 2^53.
- [ ] **No argument mutated** — new values returned; a no-op state change returns the same object; parameters `readonly`.
- [ ] **No `boolean` flag argument picking behaviour** — a literal union instead.
- [ ] **One absent value** — `undefined`; `null` only where an external format forces it, converted at the boundary.

## §2 Generics and derived types

- [ ] **Every type parameter earns its place** — it links two or more positions; delete it if removing it says the same thing. `generics.md`
- [ ] **Constraints as narrow as the real requirement** — no `extends Function`/`any`/`object` standing in for a specific shape.
- [ ] **Inference fills type parameters** — callers don't pass `<T>` by hand without reason.
- [ ] **Generic helpers preserve caller types** — return `F`/`T`, not `any`.
- [ ] **Nothing restated that could be derived** — unions from `keyof`/`(typeof x)[number]`, return types from `ReturnType`, element types from indexed access. `deriving.md`
- [ ] **Derived vs decoupled chosen on purpose** — coupled when they must move together; written out when one is a contract that must stay put.
- [ ] **Variations derived** with `Pick`/`Omit`/`Partial`/`Record`, not hand-copied; every `Omit` key spell-checked (or `Pick` used). `utility-types.md`
- [ ] **No hand-rolled reimplementation** of `Partial`/`Pick`/`Omit`/`ReturnType` and friends.
- [ ] **Distributivity intentional** — a conditional over a union distributes only where meant; `[T] extends [U]` where it shouldn't. `mapped-and-conditional.md`
- [ ] **Clever transforms carry a one-line comment.**

### Typed libraries (schema, codec, builder)

When callers depend on the types the library infers. `typed-library.md`

- [ ] **`Infer<typeof schema>` is precise** — no `any`, no `unknown` where a shape was declared.
- [ ] **Optional keys inferred as `?: T`**, not a required `T | undefined` (`InferShape`).
- [ ] **`ParseResult<T>` from `parse`**, with a closed `ErrorCode` (`templates/result.ts`).
- [ ] **Public types pinned by type-level tests**, rejections included.
- [ ] **Source stays navigable** — split by constructor family, `index.ts` exports the public API only.

## §3 Assertions and suppressions

- [ ] **Annotation unless the narrow type is used.** Tie-breaker: do you use the specific keys/literals afterwards? No → annotation. Yes → `satisfies`. Also frozen → `as const satisfies`. A `let` you reassign or an empty seed → annotation. `satisfies-vs-as.md`
- [ ] **No `as` on untrusted input** — external data parsed as `unknown` and schema-validated.
- [ ] **Every `as` and `!` has a comment** stating what you know that the compiler doesn't.
- [ ] **No `as any`**; `as unknown as T` only at a named, commented unsound boundary.
- [ ] **Suppressions are `@ts-expect-error` with a reason** — no bare `@ts-ignore`, no `@ts-nocheck`. `error-suppression.md`
- [ ] **No suppression of an error you didn't understand** — confusing errors named (excess property, fresh vs stale, type vs value), not cast past. `the-weird-parts.md`

## §4 Config

- [ ] **The small explicit base**, not `tsc --init`'s commented dump. `tsconfig.md`
- [ ] **`strict: true`** written out and never partially disabled; **`noUncheckedIndexedAccess`**, **`noImplicitOverride`**, **`noImplicitReturns`** and **`noFallthroughCasesInSwitch`** on. `strictness.md`
- [ ] **`module` set explicitly** — `nodenext` (Node runs it) or `preserve` (a bundler does). `modules.md`
- [ ] **One emitter** — `tsc` (`outDir`) or a bundler (`"noEmit": true`), not both.
- [ ] **`verbatimModuleSyntax`** and **`isolatedModules`** on; **`erasableSyntaxOnly`** when the runtime only strips types.
- [ ] **`types` lists the ambient packages used** (`"node"`, test globals) — it defaults to `[]`.
- [ ] **`target`/`lib` aligned**; `dom` only when it runs in the browser.
- [ ] **Library?** `declaration: true`, `isolatedDeclarations: true` (+ `composite`/`declarationMap` in a monorepo).
- [ ] **No rejected options** (`baseUrl`, `moduleResolution: node10`) — `anti-patterns.md` § Rejected options.
- [ ] **The Verify step in `tsconfig.md` passes** — `--showConfig` as expected, the index-access probe errors.

## §5 Testing

- [ ] **Type-as-product is type-tested** — generics, derived/utility types, overloads, schema-inferred types have `expectTypeOf` assertions, not just value assertions. `type-tests.md`
- [ ] **The type-check covers the test files** — `type-tests.md` § Which checker runs them.
- [ ] **Exact match by default** — `toEqualTypeOf`, not `toExtend`, unless "assignable to" is meant.
- [ ] **No `toExtend` against a possible `any`** — exact matchers, and `.not.toBeAny()` wherever `any` could leak.
- [ ] **Rejection cases covered** — `@ts-expect-error` with a reason, one call per directive, inside a never-called function so the bad call never runs.
- [ ] **The type test can fail** — verified by breaking the asserted type once and seeing red.
- [ ] **Runtime tests in AAA**, one behavior each, names that state the behavior; error and edge branches covered. `runtime-tests.md`
- [ ] **`tsd` reserved for library `.d.ts` release gating**, not app code.
