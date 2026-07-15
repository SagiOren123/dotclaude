# Generics

Handbook "Generics"; Total TypeScript ch 4 ("Passing Types to Functions"). A generic parameterizes
code over a type the caller supplies, **keeping the relationship** between input and output types.

## When a type parameter earns its place

A generic is justified only when a type appears in **more than one position** and those positions must
agree. `identity<T>(x: T): T` links argument to return — worth it. A parameter that appears once,
constrains nothing, and is never related to anything else is cargo:

```ts
// Pointless generic — T is used once, adds nothing over `unknown`/the concrete type:
function log<T>(x: T): void { console.log(x); }   // just `log(x: unknown)`

// Real generic — the return type depends on the argument type:
function first<T>(arr: readonly T[]): T | undefined { return arr[0]; }
```

Rule of thumb (Pocock): if you can delete the type parameter and the signature still says the same
thing, delete it.

## Constraints with `extends`

`T extends Constraint` says "T can be any type assignable to `Constraint`." It both documents the
requirement and unlocks the members you rely on:

```ts
function pluck<T, K extends keyof T>(obj: T, key: K): T[K] {
  return obj[key];                     // K extends keyof T → obj[key] is well-typed
}
pluck({ a: 1, b: 'x' }, 'b');          // returns string; 'c' would be a compile error
```

Without the constraint you cannot index `obj` by `key`, and callers could pass a key that doesn't
exist.

## Let inference fill the parameter

Well-designed generics are called **without** explicit type arguments — inference reads them off the
values. Passing `<T>` by hand is usually a sign the API is fighting you, or that you are asserting
rather than letting the value speak:

```ts
first([1, 2, 3]);          // T = number, inferred
first<number>([1, 2, 3]);  // redundant
```

Default type parameters (`<T = string>`) give inference a fallback when nothing constrains `T`.

## Generic types (not just functions)

The same applies to types: `type ApiResponse<T> = { data: T; error: string | null }`. Parameterize a
type when the container is reused across payloads; do not parameterize a type used in exactly one place.

## Over-generic APIs — the failure mode

The opposite of a missing generic is a type so parameterized nobody can read it. Signs you have gone
too far: three or more type parameters that could be inferred or fixed; constraints so wide
(`T extends any`, `T extends Function`) they constrain nothing; a signature a teammate cannot read
without a whiteboard. Prefer the least generic API that serves the real call sites (YAGNI). Add a
parameter when a second concrete caller needs it, not in anticipation.
