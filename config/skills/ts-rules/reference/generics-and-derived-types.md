# Generics and derived types

```ts
function first<T>(arr: readonly T[]): T | undefined { return arr[0]; } // T links argument to return
function log<T>(x: T): void {}                                         // T used once: take `unknown`
function pluck<T, K extends keyof T>(obj: T, key: K): T[K] { return obj[key]; }
function memo<F extends (...args: any[]) => any>(fn: F): F { … }       // accepts any function, returns the caller's type
```

- A well-designed generic is called without type arguments; passing `<T>` by hand usually means the API fights its callers.
- Derive when two types must change together (`type Role = (typeof ROLES)[number]`, `Awaited<ReturnType<typeof load>>`). The usual contract that must not move: an external API shape. Prefer `interface B extends A` over `Pick<A, …>` for a named, stable shape: rename and find-references follow `extends`.
- **`Omit` does not check its keys** (`K extends keyof any`): `Omit<User, 'pasword'>` omits nothing and ships the field. Use `Pick`, or `StrictOmit<T, K extends keyof T> = Omit<T, K>`.
- `Partial` is shallow. A `Partial<T>` parameter lets every field be missing: `Pick`/`Required` when only some are optional.
- Key remapping drops a key when the `as` clause returns `never`. Distribution is why `Exclude<'a' | 'b', 'a'>` is `'b'`.
