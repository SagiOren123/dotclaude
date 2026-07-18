# Objects and Interfaces

Total TypeScript ch 6; Handbook "Objects". How to shape object types, and when `interface` earns its
keep over `type`.

## `interface` vs `type`

Both describe an object shape. Pick by what you are doing, then be consistent:

- **`interface`** for an object shape that is part of a public API or may be **extended/implemented** —
  it reads as a declaration, supports `extends`, and a class can `implements` it. Interfaces also
  **declaration-merge** (two `interface Foo` in scope combine), which is what you want for augmenting
  library types and exactly what you do *not* want by accident.
- **`type`** for everything that is not a plain object shape: **unions**, **intersections**, **tuples**,
  function types, and **mapped/conditional** types. `type` cannot be reopened, which is usually a
  feature.

Neither is faster or "more correct" for a plain object. Do not model the same concept as both.

```ts
interface User { id: string; name: string }          // extensible shape
type Id = string | number;                            // union — must be `type`
type Point = readonly [number, number];               // tuple — must be `type`
```

## Combining shapes: `extends` vs `&`

- `interface B extends A` — B gets A's members; conflicts are an **error at declaration** (you find
  out immediately).
- `type C = A & B` — an intersection; conflicting properties silently become `never`, which surfaces
  later and further away. Prefer `interface extends` when both sides are object shapes.

## Optional and readonly

- `name?: string` means the property may be **absent**. Under `exactOptionalPropertyTypes` that is
  distinct from `name: string | undefined` (present but undefined) — see `../~/gitClones/dotclaude/customRepos/ts-engineering/skills/ts-config/`.
- `readonly` prevents reassignment of that property (shallow). `ReadonlyArray<T>` / `readonly T[]`
  for arrays you hand out and do not want mutated.

## Index signatures vs `Record`

An index signature types an object with **dynamic** keys:

```ts
interface Scores { [player: string]: number }
type Scores2 = Record<string, number>; // same thing, shorter
```

Two traps:
- Under `noUncheckedIndexedAccess`, `scores['x']` is `number | undefined` — because the key may be
  missing. That is correct; handle the `undefined`.
- Use `Record<Key, V>` with a **union key** to require exactly those keys:
  `Record<'a' | 'b', number>` demands both `a` and `b`, unlike an open index signature.

## Reduce duplication with utility types

When a type is a *variation* of another, derive it — do not hand-copy the fields:

```ts
interface User { id: string; name: string; email: string; passwordHash: string }
type PublicUser = Omit<User, 'passwordHash'>;         // stays in sync with User
type UserDraft  = Partial<Pick<User, 'name' | 'email'>>;
type UserUpdate = Pick<User, 'name' | 'email'>;
```

Details and the sharp edges (`Omit` is not key-checked, `Readonly`/`Partial` are shallow):
`references/utility-types.md`.
