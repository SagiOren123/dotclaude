# Mapped, Conditional, and Template-Literal Types

Handbook "Mapped Types", "Conditional Types", "Template Literal Types". The transform toolkit — reach
for it when a utility type does not already do the job, and stop as soon as one does.

## Mapped types — transform every key

`{ [K in keyof T]: … }` walks the keys of `T` and produces a new type. This is how `Partial`,
`Readonly`, and friends are built:

```ts
type MyPartial<T> = { [K in keyof T]?: T[K] };
type MyReadonly<T> = { readonly [K in keyof T]: T[K] };
```

**Modifiers** add or strip `?`/`readonly`: `-?` makes required, `-readonly` makes mutable:

```ts
type Mutable<T> = { -readonly [K in keyof T]: T[K] };
type Concrete<T> = { [K in keyof T]-?: T[K] };
```

**Key remapping** with `as` renames or filters keys:

```ts
type Getters<T> = { [K in keyof T & string as `get${Capitalize<K>}`]: () => T[K] };
// { name: string } → { getName: () => string }
```

Return `never` from the `as` clause to **drop** a key.

### `InferShape` — optional keys as `?: T`, not required `T | undefined`

When building a schema DSL, keys whose schema output includes `undefined` (from `optional(...)`)
must become **optional properties** on the inferred object — otherwise callers must write
`age: undefined` and `exactOptionalPropertyTypes` / readability suffer.

```ts
type Infer<S> = S extends Schema<infer T> ? T : never;
type Shape = Readonly<Record<string, Schema<unknown>>>;

type Prettify<T> = { [K in keyof T]: T[K] } & {};

type InferShape<S extends Shape> = Prettify<
  {
    [K in keyof S as undefined extends Infer<S[K]> ? never : K]: Infer<S[K]>;
  } & {
    [K in keyof S as undefined extends Infer<S[K]> ? K : never]?: Exclude<
      Infer<S[K]>,
      undefined
    >;
  }
>;
```

**Anti-pattern:** `{ age: number | undefined }` as a *required* key when runtime treats missing as
optional. Prefer `{ age?: number }`.

### Deep versions (what `Partial`/`Readonly` don't give you)

Built-in mapped utilities are shallow. Recurse for depth:

```ts
type DeepReadonly<T> = {
  readonly [K in keyof T]: T[K] extends object ? DeepReadonly<T[K]> : T[K];
};
```

## Conditional types — branch on a type

`T extends U ? X : Y` chooses a type by testing assignability. With **`infer`** you capture a piece of
the matched type:

```ts
type ElementOf<T> = T extends readonly (infer E)[] ? E : never;
type MyReturn<F> = F extends (...args: any[]) => infer R ? R : never;
type Unwrap<T> = T extends Promise<infer V> ? Unwrap<V> : T; // recursive, like Awaited
```

**Distributivity:** a conditional over a *naked* type parameter distributes across a union — it runs
per member. This is why `Exclude<'a' | 'b', 'a'>` is `'b'`:

```ts
type NonString<T> = T extends string ? never : T;
type R = NonString<string | number | boolean>; // number | boolean
```

To *stop* distribution, wrap both sides in a tuple: `[T] extends [U] ? …`.

## Template-literal types — build string types

Combine literal types into new string literals, and pattern-match them with `infer`:

```ts
type Route = `/${string}`;                       // any path
type Method = 'get' | 'post';
type Handler = `${Method} /users`;               // 'get /users' | 'post /users'

type ParseId<T> = T extends `user_${infer Id}` ? Id : never;
type X = ParseId<'user_42'>;                     // '42'
```

Pair with the intrinsic `Uppercase`/`Lowercase`/`Capitalize`/`Uncapitalize`.

## Stop when a utility already does it

These are powerful and, past a point, unreadable. Before hand-writing a mapped/conditional type,
check `../~/gitClones/dotclaude/customRepos/ts-engineering/skills/ts-reference/references/utility-types.md`: if `Pick`/`Omit`/`Partial`/`Record`/
`Exclude`/`Extract`/`ReturnType` expresses it, use that. Reserve the hand-written transform for the
shape no utility covers — and add a comment when the type gets clever.
