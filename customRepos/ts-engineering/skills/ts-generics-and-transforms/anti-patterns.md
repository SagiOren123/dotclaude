# ts-generics-and-transforms Anti-Patterns

## The pointless type parameter

```ts
function wrap<T>(value: T): { value: T } { return { value }; }  // fine — T is related
function send<T>(url: string): void {}                          // ← T used nowhere
```

A type parameter that appears in only one position (or none) relates nothing and should be deleted.
If removing `<T>` leaves the signature saying the same thing, remove it.

## Restating a type that already exists as a derivation

```ts
const ROLES = ['admin', 'editor', 'viewer'] as const;
type Role = 'admin' | 'editor' | 'viewer';   // ← drifts the moment ROLES changes
```

Derive it: `type Role = (typeof ROLES)[number]`. The same bug appears as a hand-written return type
that should be `ReturnType<typeof fn>`, or a key union that should be `keyof T`.

## Over-wide constraint that constrains nothing

```ts
function call<T extends Function>(fn: T) {}   // Function is unsafe and near-unconstrained
function call2<A extends any[], R>(fn: (...a: A) => R) {} // says what you actually mean
```

`extends Function`, `extends any`, `extends object` (when you meant a specific shape) document a
requirement the code does not actually enforce. Constrain to the real shape.

## Forgetting distribution in a conditional type

```ts
type NonNull<T> = T extends null | undefined ? never : T;
type R = NonNull<string | null>; // distributes → string   (usually what you want)

type IsNever<T> = [T] extends [never] ? true : false; // wrap in tuples to STOP distribution
```

If a conditional type gives a surprising result over a union, it is distributivity. Wrap both sides in
`[ ]` to turn it off when you want the union treated as a whole.

## Hand-writing a mapped/conditional type a utility already provides

```ts
type Optional<T> = { [K in keyof T]?: T[K] };  // this is just Partial<T>
```

Reinventing `Partial`/`Pick`/`Omit`/`ReturnType` adds a maintenance burden and a chance to get an edge
case wrong. Use the built-in; reserve custom transforms for shapes no utility covers.

## `any[]` leaking through a generic helper

```ts
function memo<F extends (...args: any[]) => any>(fn: F): F { /* … */ }
```

The `any[]`/`any` here is often necessary to accept *any* function, but make sure the **return** type
is `F` (preserving the caller's types), not `any`. A helper that takes a typed function and hands back
`any` has thrown away everything the generic was for.
