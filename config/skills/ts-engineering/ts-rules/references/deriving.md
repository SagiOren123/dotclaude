# Deriving Types

Total TypeScript ch 10 ("Deriving Types"); Handbook `keyof`/`typeof`/indexed-access pages. **One
source of truth.** A type you can compute from a value or another type should be computed, so the two
never disagree.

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
| An object type | the same keys, transformed | a mapped type ([mapped-and-conditional.md](mapped-and-conditional.md)) |
| A type | branch on its shape | a conditional type, with `infer` |
| String literals | new literals built from them | a template-literal type |

## From a value: `typeof` + `keyof`

When the runtime value is the source of truth (a config, a lookup table, a list of allowed values),
derive the type from it — do not maintain a parallel type by hand.

```ts
const CONFIG = {
  env: 'prod',
  retries: 3,
  endpoints: ['/a', '/b'],
} as const;

type Config = typeof CONFIG;          // exact shape, readonly, literal values
type ConfigKey = keyof typeof CONFIG; // 'env' | 'retries' | 'endpoints'
```

`typeof` (the *type-level* one, not the runtime `typeof`) turns a value into its type. `keyof` turns
an object type into the union of its keys. Together they are the most common deriving pair.

## From an array of constants: `[number]` indexing

`as const` + indexed access gives a union from a list — the single-source-of-truth alternative to
writing the union twice:

```ts
const ROLES = ['admin', 'editor', 'viewer'] as const;
type Role = (typeof ROLES)[number];   // 'admin' | 'editor' | 'viewer'
```

Add a role to the array and the type updates. Write the union separately and it rots.

## Indexed access: `T[K]`

Reach into a type by key, exactly as you would reach into a value:

```ts
interface User { id: string; address: { city: string; zip: string } }
type Id = User['id'];                 // string
type City = User['address']['city'];  // string — chain it
type Values = User[keyof User];       // union of all property types
```

## From functions: `ReturnType`, `Parameters`, `Awaited`

Derive a type from a function you already have, so a change to the function updates the type:

```ts
function createUser(name: string, age: number) {
  return { id: nextId(), name, age, createdAt: new Date() };
}
type NewUser = ReturnType<typeof createUser>;      // { id: string; name: string; age: number; createdAt: Date }
type Args = Parameters<typeof createUser>;         // [name: string, age: number]

async function load() { return fetchUser(); }
type Loaded = Awaited<ReturnType<typeof load>>;    // unwraps the Promise
```

This is the "single source of truth" pattern: the function's implementation *is* the type; consumers
derive from it rather than duplicating it.

## Deriving vs decoupling — when NOT to derive

Deriving couples two things: change the source and every derived type changes with it. That is exactly
what you want when they *should* move together (a `PublicUser` that must track `User`). It is exactly
what you do *not* want across a **boundary you are trying to keep stable** — e.g. an external API
contract should not silently change because you refactored an internal function's return type.
Pocock's rule: **derive when the two should change together; decouple (write the type explicitly) when
one is a contract that must stay put even if the other moves.**

Prefer `interface B extends A` over `Pick<A, …>` when `B` is a named, stable shape: rename and
find-references follow `extends`, not `Pick`.
