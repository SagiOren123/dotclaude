# Utility Types

Total TypeScript ch 6 ("Reducing Duplication"); the Handbook's "Utility Types" page
(<https://www.typescriptlang.org/docs/handbook/utility-types.html>). Every utility is an ordinary type
defined in TypeScript's `lib/*.d.ts` (mostly `lib.es5.d.ts`) — no compiler magic. When an edge case is
unclear, read the one-line definition (go-to-definition, or under TS 7
`node_modules/@typescript/typescript-<platform>/lib/`): it tells you exactly what happens.

## The rule

When a type is a **variation of an existing type**, derive it. A hand-copied duplicate drifts the first
time one side changes; a derived one cannot.

```ts
interface Product {
  id: string;
  name: string;
  priceCents: number;
  internalCostCents: number;
}

type PublicProduct = Omit<Product, 'internalCostCents'>;
type ProductDraft  = Partial<Omit<Product, 'id'>>;
type PriceUpdate   = Pick<Product, 'id' | 'priceCents'>;
```

## Object shape

| Type | Definition (essence) | Does |
|---|---|---|
| `Partial<T>` | `{ [K in keyof T]?: T[K] }` | Every property optional (a patch / draft) |
| `Required<T>` | `{ [K in keyof T]-?: T[K] }` | Every property required (strips `?`) |
| `Readonly<T>` | `{ readonly [K in keyof T]: T[K] }` | Every property `readonly` (shallow) |
| `Pick<T, K extends keyof T>` | `{ [P in K]: T[P] }` | Keep only keys `K` |
| `Omit<T, K extends keyof any>` | `Pick<T, Exclude<keyof T, K>>` | Drop keys `K` — **not** key-checked |
| `Record<K, V>` | `{ [P in K]: V }` | An object with keys `K`, values `V` |

## Union manipulation

| Type | Definition | Does |
|---|---|---|
| `Exclude<T, U>` | `T extends U ? never : T` | Remove members of `T` assignable to `U` |
| `Extract<T, U>` | `T extends U ? T : never` | Keep members of `T` assignable to `U` |
| `NonNullable<T>` | `T & {}` | Remove `null` and `undefined` |

`Exclude` and `Extract` are **distributive**: over a union `A | B | C`, the conditional runs per member.

## Function and class types

| Type | Does |
|---|---|
| `Parameters<F>` | Tuple of a function's parameter types |
| `ReturnType<F>` | A function's return type |
| `ConstructorParameters<C>` | Tuple of a constructor's parameter types |
| `InstanceType<C>` | The instance type a constructor produces |
| `ThisParameterType<F>` | The type of an explicit `this` parameter |
| `OmitThisParameter<F>` | `F` with its `this` parameter removed |
| `Awaited<T>` | What a `Promise<T>` resolves to, recursively — models `await` |

## String literal transforms

`Uppercase<S>`, `Lowercase<S>`, `Capitalize<S>`, `Uncapitalize<S>` — intrinsic, used with
template-literal types ([mapped-and-conditional.md](mapped-and-conditional.md)).

## The sharp edges

- **`Omit` does not check its keys.** Its `K` is `keyof any`, so `Omit<Product, 'nmae'>` (typo) is not an
  error and omits nothing. `Pick` constrains `K` to `keyof T`. Prefer `Pick` when it expresses the same
  intent, or write a key-checked `StrictOmit<T, K extends keyof T> = Omit<T, K>`.
- **`Partial` and `Readonly` are shallow.** `Readonly<{ a: { b: number } }>` still lets you write
  `x.a.b = 1`. For depth, a recursive mapped type ([mapped-and-conditional.md](mapped-and-conditional.md))
  or `as const` on the value.
- **`Partial` can hide required fields you needed.** A `Partial<T>` parameter means every field can be
  missing — sometimes a bug, not a convenience. Use `Pick`/`Required` when only some fields are optional.

## Derive from values, not just types

You often don't need to write the base type at all — derive it from the runtime value with `typeof` and
`keyof`, so there is one source of truth ([deriving.md](deriving.md)).
