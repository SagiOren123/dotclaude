# Generics and derived types

## A type parameter relates positions

A generic is justified only when a type appears in more than one position and those positions must
agree:

```ts
function first<T>(arr: readonly T[]): T | undefined { return arr[0]; } // links argument to return
function log<T>(x: T): void { console.log(x); }                         // T used once: `log(x: unknown)`
function send<T>(url: string): void {}                                  // T used nowhere
```

If you can delete the type parameter and the signature still says the same thing, delete it (Pocock).

**Constrain to the real requirement.** The constraint documents the requirement and unlocks the
members you rely on:

```ts
function pluck<T, K extends keyof T>(obj: T, key: K): T[K] {
  return obj[key];                     // K extends keyof T → obj[key] is well-typed
}
pluck({ a: 1, b: 'x' }, 'b');          // string; 'c' is a compile error
```

`extends Function`, `extends any`, and `extends object` (where a specific shape was meant) document a
requirement the code does not enforce. Constrain to the shape, and link the positions:

```ts
function call<A extends unknown[], R>(fn: (...a: A) => R, ...args: A): R { // A and R link fn to args and result
  return fn(...args);
}
```

**Let inference fill it.** A well-designed generic is called without type arguments: `first([1, 2,
3])`, not `first<number>([1, 2, 3])`. Passing `<T>` by hand usually means the API fights its callers,
or you are asserting rather than letting the value speak. A default (`<T = string>`) gives inference
a fallback when nothing constrains `T`.

**Return the caller's type.**

```ts
function memo<F extends (...args: any[]) => any>(fn: F): F { /* … */ }
```

The `any[]`/`any` constraint is often needed to accept *any* function, but the return type is `F`. A
helper that takes a typed function and hands back `any` has thrown away everything the generic was for.

**Stay least generic.** Three or more type parameters that could be inferred or fixed, or a signature a
teammate cannot read without a whiteboard, has gone too far. Parameterize a type
(`type ApiResponse<T> = { data: T; error: string | null }`) when a second concrete payload needs it,
not in anticipation.

## Derive, don't restate

A type you can compute from a value or another type is computed, so the two never disagree.

```ts
const ROLES = ['admin', 'editor', 'viewer'] as const;
type Role = (typeof ROLES)[number];          // 'admin' | 'editor' | 'viewer' — tracks ROLES
type Role2 = 'admin' | 'editor' | 'viewer';  // ← drifts the moment ROLES changes

function createUser(name: string, age: number) {
  return { id: nextId(), name, age, createdAt: new Date() };
}
type NewUser = ReturnType<typeof createUser>;

async function load() { return fetchUser(); }
type Loaded = Awaited<ReturnType<typeof load>>; // unwraps the Promise
```

**Derive vs decouple.** Deriving couples two things: change the source and every derived type changes.
Derive when the two should change together (a `PublicUser` that must track `User`); write the type out
when one is a contract that must stay put even if the other moves (an external API shape vs an
internal function's return type). Prefer `interface B extends A` over `Pick<A, …>` when `B` is a named,
stable shape: rename and find-references follow `extends`, not `Pick`.

## Utility types

When a type is a variation of an existing type, derive it with a utility; a hand-copied duplicate
drifts the first time one side changes.

```ts
type PublicProduct = Omit<Product, 'internalCostCents'>;
type ProductDraft  = Partial<Omit<Product, 'id'>>;
type PriceUpdate   = Pick<Product, 'id' | 'priceCents'>;
```

Every utility is an ordinary type in TypeScript's `lib/*.d.ts` (mostly `lib.es5.d.ts`), no compiler
magic. When an edge case is unclear, read its one-line definition (go-to-definition, or under TS 7
`node_modules/@typescript/typescript-<platform>/lib/`), or the Handbook's Utility Types page
(<https://www.typescriptlang.org/docs/handbook/utility-types.html>):

| Type | Definition (essence) |
|---|---|
| `Partial<T>` | `{ [K in keyof T]?: T[K] }` |
| `Required<T>` | `{ [K in keyof T]-?: T[K] }` |
| `Readonly<T>` | `{ readonly [K in keyof T]: T[K] }` |
| `Pick<T, K extends keyof T>` | `{ [P in K]: T[P] }` |
| `Omit<T, K extends keyof any>` | `Pick<T, Exclude<keyof T, K>>` — **not** key-checked |
| `Record<K, V>` | `{ [P in K]: V }` |
| `Exclude<T, U>` | `T extends U ? never : T` (distributive) |
| `Extract<T, U>` | `T extends U ? T : never` (distributive) |
| `NonNullable<T>` | `T & {}` |

The sharp edges:

- **`Omit` does not check its keys.** Its `K` is `keyof any`:

  ```ts
  type PublicUser = Omit<User, 'pasword'>; // typo — omits nothing, ships the field
  ```

  A green build here is not a correct type. Prefer `Pick` when it says the same thing, or a
  key-checked `StrictOmit<T, K extends keyof T> = Omit<T, K>`.
- **`Partial` and `Readonly` are shallow.** `Readonly<{ a: { b: number } }>` still lets you write
  `x.a.b = 1`. For depth, a recursive mapped type (below) or `as const` on the value.
- **A `Partial<T>` parameter lets every field be missing**, sometimes a bug rather than a convenience.
  Use `Pick`/`Required` when only some fields are optional.

## Mapped, conditional, and template-literal types

For the shape no utility covers.

- **Modifiers**: `-?` strips optional (`{ [K in keyof T]-?: T[K] }`), `-readonly` strips readonly.
- **Key remapping** with `as` renames or filters keys; an `as` clause that returns `never` drops the
  key:

  ```ts
  type Getters<T> = { [K in keyof T & string as `get${Capitalize<K>}`]: () => T[K] };
  // { name: string } → { getName: () => string }
  ```

  `InferShape` in [typed-library.md](typed-library.md) uses it to infer optional keys as `?: T`.
- **Depth**, which the built-ins lack:

  ```ts
  type DeepReadonly<T> = {
    readonly [K in keyof T]: T[K] extends object ? DeepReadonly<T[K]> : T[K];
  };
  ```

- **`infer`** captures part of a matched type, including inside a template literal:

  ```ts
  type ElementOf<T> = T extends readonly (infer E)[] ? E : never;
  type ParseId<T> = T extends `user_${infer Id}` ? Id : never; // ParseId<'user_42'> = '42'
  ```

- **Distribution.** A conditional over a naked type parameter runs once per union member; that is why
  `Exclude<'a' | 'b', 'a'>` is `'b'`. When a conditional gives a surprising result over a union, it is
  distribution. Wrap both sides in a tuple to treat the union as a whole:

  ```ts
  type NonNull<T> = T extends null | undefined ? never : T;
  type R = NonNull<string | null>;                      // distributes → string (usually wanted)
  type IsNever<T> = [T] extends [never] ? true : false; // tuples stop distribution
  ```
