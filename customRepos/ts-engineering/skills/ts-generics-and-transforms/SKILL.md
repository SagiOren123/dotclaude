---
name: ts-generics-and-transforms
description: Write TypeScript generics and derived types to a consistent standard — generic functions with the right constraints and inference, and types derived from other types or values with keyof, typeof, indexed access, ReturnType/Parameters/Awaited, and mapped/conditional/template-literal types. Use when asked to write a generic function or type, add a type parameter or constraint, derive a type from a value or another type instead of restating it, build a mapped or conditional type, use infer, or work with keyof/typeof/indexed access.
---

# TypeScript Generics and Transforms

Produces types with **one source of truth**: a generic that infers what the caller passes, and a
derived type that changes automatically when the thing it is derived from changes.

The rules are in `~/gitClones/dotclaude/customRepos/ts-engineering/CLAUDE.md`. The authority behind them is in `~/gitClones/dotclaude/customRepos/ts-engineering/skills/ts-reference/`. This skill is
how to apply them.

## Two jobs, one principle

**Generics** parameterize a function or type over a type the caller supplies — write it once, keep
the type relationship. **Deriving** computes a type from an existing type or value instead of
restating it. Both exist to kill duplication: a type written twice drifts.

## Start here

1. **Add a type parameter only to preserve a relationship.** A generic earns its place when input and
   output types are *linked* (`identity<T>(x: T): T`). If a parameter appears once and constrains
   nothing, it is not doing anything — a plain type is clearer. `references/generics.md`.
2. **Constrain with `extends`, and let inference fill the parameter.** Callers should rarely pass
   type arguments explicitly; the constraint documents the requirement and inference does the rest.
   `references/generics.md`.
3. **Derive before you restate.** Need the return type of a function, the element of an array, the
   keys of an object, the resolved value of a promise? Use `ReturnType`, indexed access, `keyof`,
   `Awaited` — do not hand-write it. `references/deriving.md`.
4. **Derive from the value when the value is the source of truth.** `typeof config` + `keyof` beats a
   separate type you must keep in sync with the config. `references/deriving.md`.
5. **Reach for mapped/conditional/template-literal types to transform shapes** — but stop when a
   utility type already does it. `references/mapped-and-conditional.md`.
6. **Check `anti-patterns.md`**, then run `checklist.md`.

## What tool for what job

| You have | You want | Tool |
|---|---|---|
| A function | its return type | `ReturnType<typeof fn>` |
| A function | its parameter types | `Parameters<typeof fn>` |
| A `Promise<T>` | `T` | `Awaited<…>` |
| An object type | its keys as a union | `keyof T` |
| A value (const) | its type | `typeof value` |
| An object type + a key | the value type | `T[K]` (indexed access) |
| An array type | its element type | `T[number]` |
| An object type | the same keys, transformed | a **mapped type** `{ [K in keyof T]: … }` |
| A type | branch on its shape | a **conditional type** `T extends U ? X : Y` (+ `infer`) |
| String literals | combine into new ones | a **template-literal type** |

## References

| File | Covers |
|---|---|
| `references/generics.md` | Generic functions/types, constraints, defaults, when inference works and when it doesn't, over-generic APIs |
| `references/deriving.md` | `keyof`, `typeof`, indexed access, `T[number]`, `ReturnType`/`Parameters`/`Awaited`, deriving vs decoupling |
| `references/mapped-and-conditional.md` | Mapped types, key remapping, **`InferShape` optionals**, conditional types, `infer`, distributivity, template-literal types |

## Verify

```ts
// Derived, not restated — change the value and the type follows:
const ROLES = ['admin', 'editor', 'viewer'] as const;
type Role = (typeof ROLES)[number];            // 'admin' | 'editor' | 'viewer'

// Generic that preserves the relationship:
function first<T>(arr: readonly T[]): T | undefined { return arr[0]; }
const r = first(ROLES);                          // r: Role | undefined — inferred, no type arg
```

Run `tsc --noEmit`. If you find yourself writing a union that already exists as `keyof`/`typeof`
somewhere, that is the signal to derive instead.
