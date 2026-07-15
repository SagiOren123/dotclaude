# ts-types Anti-Patterns

Each reads as correct and passes a casual review. Each is a bug the type system would have caught if
the type were written honestly.

## `any` at the boundary, silently untyping everything downstream

```ts
async function load(): Promise<any> {        // ← the leak
  return fetch('/api/user').then((r) => r.json());
}
const user = await load();
user.emial;                                  // no error — `any` disabled the check
```

`Promise<any>` makes every consumer of `user` unchecked. Take the edge as `unknown` and narrow (a
schema is best); return the real type.

## Boolean soup instead of a discriminated union

```ts
interface State { isLoading: boolean; isError: boolean; data?: Data; error?: Error }
```

This admits `isLoading && isError`, `data` present while `isError`, and every other contradiction. A
`{ status: 'loading' | 'error' | 'success'; … }` union forbids them by construction. If two booleans
can never both be true, they are one union.

## Annotating what inference already knew

```ts
const names: string[] = users.map((u): string => u.name); // both annotations are noise
```

Inference gives `string[]` and `string`. The annotations add nothing and must be kept in sync by
hand. Annotate the *boundary* (the function's params and public return), not every local.

## Asserting past a check instead of narrowing

```ts
function firstChar(x: string | undefined) {
  return (x as string)[0]; // ← lies; crashes when x is undefined
}
```

`as` silences the compiler's correct warning. Narrow: `if (x) return x[0];`. Every `as` on a union is
a narrowing you skipped.

## `Omit` with an unchecked (mistyped) key

```ts
type PublicUser = Omit<User, 'pasword'>; // typo — omits nothing, ships the field
```

`Omit` accepts any key without checking it against `keyof User`. Prefer `Pick`, or a key-checked
`StrictOmit`. A green build here is not a correct type.

## Index access assumed present under `noUncheckedIndexedAccess`

```ts
const first = list[0];
first.name; // error: first is `T | undefined`
```

This is the flag doing its job. The array may be empty. Handle the `undefined` — do not reach for `!`
to make it disappear.

## `type` and `interface` for the same concept

Modeling `User` as both an `interface` (in one file) and a `type` (in another) invites drift and
declaration-merge surprises. One concept, one declaration.
