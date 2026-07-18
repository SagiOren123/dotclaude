# Built-in Utility Types

Every one is an ordinary type defined in TypeScript's `lib/*.d.ts` (mostly `lib.es5.d.ts`) — no
compiler magic. Source: the Handbook's "Utility Types" page —
<https://www.typescriptlang.org/docs/handbook/utility-types.html>. When an edge case is unclear,
read the definition: it tells you exactly what happens.

## Object shape

| Type | Definition (essence) | Does |
|---|---|---|
| `Partial<T>` | `{ [K in keyof T]?: T[K] }` | Every property optional |
| `Required<T>` | `{ [K in keyof T]-?: T[K] }` | Every property required (strips `?`) |
| `Readonly<T>` | `{ readonly [K in keyof T]: T[K] }` | Every property `readonly` (shallow) |
| `Pick<T, K>` | `{ [P in K]: T[P] }` | Keep only keys `K` |
| `Omit<T, K>` | `Pick<T, Exclude<keyof T, K>>` | Drop keys `K` — **not** key-checked, see note |
| `Record<K, V>` | `{ [P in K]: V }` | An object with keys `K`, values `V` |

**`Omit` does not check its keys.** `Omit<User, 'emial'>` (typo) is not an error — `Omit` accepts
any `PropertyKey`. `Pick` *does* constrain `K` to `keyof T`. Prefer `Pick` when you can express the
same intent, or write a key-checked `StrictOmit` helper.

## Union manipulation (conditional types)

| Type | Definition | Does |
|---|---|---|
| `Exclude<T, U>` | `T extends U ? never : T` | Remove members of `T` assignable to `U` |
| `Extract<T, U>` | `T extends U ? T : never` | Keep members of `T` assignable to `U` |
| `NonNullable<T>` | `T & {}` | Remove `null` and `undefined` |

These are **distributive**: applied to a union `A | B | C`, the conditional runs per-member.

## Function types

| Type | Does |
|---|---|
| `Parameters<F>` | Tuple of a function's parameter types |
| `ReturnType<F>` | A function's return type |
| `ConstructorParameters<C>` | Tuple of a constructor's parameter types |
| `InstanceType<C>` | The instance type a constructor produces |
| `ThisParameterType<F>` | The type of an explicit `this` parameter |
| `OmitThisParameter<F>` | `F` with its `this` parameter removed |

## Async / value

| Type | Does |
|---|---|
| `Awaited<T>` | The type a `Promise<T>` (recursively) resolves to — models `await` |

## String literal transforms

`Uppercase<S>`, `Lowercase<S>`, `Capitalize<S>`, `Uncapitalize<S>` — intrinsic string-literal
transforms, used with template-literal types.

## The lie to avoid

`Readonly<T>` and `Partial<T>` are **shallow**. `Readonly<{ a: { b: number } }>` still lets you
write `x.a.b = 1`. For deep versions you write a recursive mapped type (see
`../~/gitClones/dotclaude/customRepos/ts-engineering/skills/ts-generics-and-transforms/references/mapped-and-conditional.md`) or use `as const` on the
value.
