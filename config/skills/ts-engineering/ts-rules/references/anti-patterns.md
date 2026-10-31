# TypeScript anti-patterns

Each reads as correct and passes a casual review — most of them pass `tsc`. Each is a bug the type
system would have caught if the types were written honestly, or a check that was quietly turned off.

- [Types](#types)
- [Generics and derived types](#generics-and-derived-types)
- [Assertions and suppressions](#assertions-and-suppressions)
- [Config](#config)
- [Testing](#testing)

## Types

### `any` at the boundary, silently untyping everything downstream

```ts
async function load(): Promise<any> {        // ← the leak
  return fetch('/api/user').then((r) => r.json());
}
const user = await load();
user.emial;                                  // no error — `any` disabled the check
```

`Promise<any>` makes every consumer of `user` unchecked. Take the edge as `unknown` and narrow (a
schema is best); return the real type.

### Boolean soup instead of a discriminated union

```ts
interface State { isLoading: boolean; isError: boolean; data?: Data; error?: Error }
```

This admits `isLoading && isError`, `data` present while `isError`, and every other contradiction. A
`{ status: 'loading' | 'error' | 'success'; … }` union forbids them by construction. If two booleans
can never both be true, they are one union.

### Annotating what inference already knew

```ts
const names: string[] = users.map((u): string => u.name); // both annotations are noise
```

Inference gives `string[]` and `string`. The annotations add nothing and must be kept in sync by
hand. Annotate the *boundary* (the function's params and public return), not every local.

### Asserting past a check instead of narrowing

```ts
function firstChar(x: string | undefined) {
  return (x as string)[0]; // ← lies; crashes when x is undefined
}
```

`as` silences the compiler's correct warning. Narrow: `if (x) return x[0];`. Every `as` on a union is
a narrowing you skipped.

### Index access assumed present under `noUncheckedIndexedAccess`

```ts
const first = list[0];
first.name; // error: first is `T | undefined`
```

This is the flag doing its job. The array may be empty. Handle the `undefined` — do not reach for `!`
to make it disappear.

### `type` and `interface` for the same concept

Modeling `User` as both an `interface` (in one file) and a `type` (in another) invites drift and
declaration-merge surprises. One concept, one declaration.

### Comment-only "brands" that don't stop mixing

```ts
/** User id */ type UserId = string;
/** Order id */ type OrderId = string;
charge(userId); // compiles — aliases are erased; both are just string
```

A JSDoc tag is not a brand. Use `Brand<T, B>` so `UserId` is not assignable to `OrderId`, and prove it
with `@ts-expect-error`. See [`annotations-and-inference.md`](annotations-and-inference.md).

### Parsing numbers with `+`, `parseInt`, or `.map(parseInt)`

```ts
['11', '5', '10'].map(parseInt); // [11, NaN, 2] — map passes the index as the radix
parseInt('12 dwarves');          // 12 — trailing characters ignored
Number(''); Number(' ');         // 0, 0 — blank input parses
```

`Number(s)` alone is no better: it accepts `' 3'`, `'1e2'` and `'0x10'`. Match the format first
(`/^\d+$/` for a whole number), then convert and range-check, or parse through the boundary schema
([errors-and-values.md](errors-and-values.md#numbers-from-outside)). Never `+s`, `parseInt(s)` for base
10, or `.map(parseInt)`.

### Object keys assumed to come back in input order

```ts
const doc = JSON.parse('{"b": 1, "10": 2}');
Object.keys(doc); // ['10', 'b'] — integer-like keys enumerate first, ascending
```

`Object.keys`, `Object.entries` and `for…in` list integer-like keys (`"10"`, `"5"`) before every other
key, whatever order the source had. A spec that says "report keys in input order" breaks only on
inputs with numeric-looking keys, so tests built from typical keys pass. When order matters, recover it
from the source text (a small scanner over the validated JSON), or keep the data as an array of
entries. A `Map` keeps insertion order for every key, but `JSON.parse` has already reordered the object
it would be built from.

## Generics and derived types

### The pointless type parameter

```ts
function wrap<T>(value: T): { value: T } { return { value }; }  // fine — T is related
function send<T>(url: string): void {}                          // ← T used nowhere
```

A type parameter that appears in only one position (or none) relates nothing: delete it.

### Restating a type that already exists as a derivation

```ts
const ROLES = ['admin', 'editor', 'viewer'] as const;
type Role = 'admin' | 'editor' | 'viewer';   // ← drifts the moment ROLES changes
```

Derive it: `type Role = (typeof ROLES)[number]`. The same bug appears as a hand-written return type
that should be `ReturnType<typeof fn>`, or a key union that should be `keyof T`.

### `Omit` with an unchecked (mistyped) key

```ts
type PublicUser = Omit<User, 'pasword'>; // typo — omits nothing, ships the field
```

`Omit` accepts any key without checking it against `keyof User`. Prefer `Pick`, or a key-checked
`StrictOmit`. A green build here is not a correct type. See [`utility-types.md`](utility-types.md).

### Over-wide constraint that constrains nothing

```ts
function call<T extends Function>(fn: T) {}                // Function is unsafe and near-unconstrained
function call2<A extends unknown[], R>(fn: (...a: A) => R, ...args: A): R { // A and R link fn to args and result
  return fn(...args);
}
```

`extends Function`, `extends any`, `extends object` (when you meant a specific shape) document a
requirement the code does not enforce. Constrain to the real shape.

### Forgetting distribution in a conditional type

```ts
type NonNull<T> = T extends null | undefined ? never : T;
type R = NonNull<string | null>; // distributes → string   (usually what you want)

type IsNever<T> = [T] extends [never] ? true : false; // wrap in tuples to STOP distribution
```

If a conditional type gives a surprising result over a union, it is distributivity. Wrap both sides in
`[ ]` to turn it off when you want the union treated as a whole.

### Hand-writing a mapped/conditional type a utility already provides

```ts
type Optional<T> = { [K in keyof T]?: T[K] };  // this is just Partial<T>
```

Reinventing `Partial`/`Pick`/`Omit`/`ReturnType` adds a maintenance burden and a chance to get an edge
case wrong. Reserve custom transforms for shapes no utility covers.

### `any` leaking through a generic helper

```ts
function memo<F extends (...args: any[]) => any>(fn: F): F { /* … */ }
```

The `any[]`/`any` constraint is often necessary to accept *any* function, but the **return** type must
be `F`, preserving the caller's types. A helper that takes a typed function and hands back `any` has
thrown away everything the generic was for.

### Optional field inferred as required `T | undefined`

```ts
type Bad = { age: number | undefined }; // caller must pass age: undefined
type Good = { age?: number };           // missing key is fine
```

When `optional(number())` means "key may be absent," a schema's `Infer` must remap the key to `?:`.
See `InferShape` in [`typed-library.md`](typed-library.md).

## Assertions and suppressions

### `as` used to validate untrusted input

```ts
const user = JSON.parse(body) as User; // ← asserts, checks nothing; wrong shape crashes later
```

`as` performs no runtime check. For external data (HTTP, JSON, `localStorage`) parse into `unknown`
and validate with a schema (Zod, Valibot), deriving the type from the schema.

### Annotating where `satisfies` was wanted (losing the narrow type)

```ts
const routes: Record<string, string> = { home: '/', about: '/about' };
routes.hom; // no error — the annotation widened the keys away
```

`satisfies Record<string, string>` would check the values *and* keep `home`/`about` as known keys, so
`routes.hom` is a compile error.

### `satisfies` where a plain annotation was wanted

```ts
let status = 'idle' satisfies Status; // type is `string`: satisfies checked the initializer only
status = 'bogus';                     // compiles — nothing guards the reassignment

const xs = [] satisfies Item[];       // type is never[]: you can't push an Item
```

`satisfies` checks one expression and leaves the variable with that expression's inferred type — which
a `let` widens to `string`, and an empty seed infers as `never[]`. Annotate when you want the value to
*be* the type (`let status: Status = 'idle'`, `const xs: Item[] = []`). "`satisfies` over `as`" does
not mean "`satisfies` over annotation."

### `as any` to "make the error go away"

```ts
(obj as any).whatever = 1; // disables checking for the whole expression
```

`as any` is not a cast, it is an off switch, and it spreads to everything derived from the expression.
If you truly need to escape the type system at one point, `as unknown as T` at least keeps the target
typed — and even that should be rare and commented.

### Bare `@ts-ignore` (and `@ts-nocheck`)

```ts
// @ts-ignore
doThing(payload); // suppresses today's error AND every future error on this line
```

Use `// @ts-expect-error <reason>` — it fails the build once the underlying issue is fixed, so it
cannot outlive its purpose. `@ts-nocheck` disables an entire file; never add it to new code.

### Non-null `!` covering a real possibility of `undefined`

```ts
const first = items.find((x) => x.id === id)!; // crashes when nothing matches
first.name;
```

`.find` can return `undefined`; `!` asserts it can't. Handle the miss (`if (!first) …` or `?? default`).
Reserve `!` for cases control flow guarantees but the compiler can't see, with a comment.

### `as` past an excess-property error instead of understanding it

```ts
const opts = { width: 1, height: 2 } as Options; // silences the typo-catcher
```

The excess-property error was telling you `height` isn't on `Options` — maybe a typo, maybe the type
is wrong. `as` hides which. Fix the type or the key; see [`the-weird-parts.md`](the-weird-parts.md).

### Using `{}` for "an object"

```ts
function handle(payload: {}) {} // accepts 1, 'x', [] — anything non-nullish
```

`{}` is "any non-null value," not "an empty/any object." Use `Record<string, unknown>` for an object
of unknown shape, `unknown` for any value.

## Config

### "strict is on" but `noUncheckedIndexedAccess` is missing

```jsonc
{ "compilerOptions": { "strict": true } } // ← stops one flag short
```

`strict` does not include `noUncheckedIndexedAccess`. Without it, `arr[0]` is typed `T` even when the
array is empty — the most common crash a "strict" project still ships. Add it (and the
other extras in the [base](tsconfig.md)).

### Weakening the config to silence errors

```jsonc
{ "strict": true, "strictNullChecks": false } // ← surrender
```

Turning off `strictNullChecks` (or `noImplicitAny`) to clear a wave of errors hides the bugs the flag
found. Fix the code, or suppress the specific lines with `@ts-expect-error` and a reason. Never lower
the whole config.

### Leaving `module` to default

Omitting `module` leaves resolution to a default (`esnext`) that names no runtime. Set it: `nodenext`
for Node, `preserve` for a bundler.

### Relying on ambient `@types`

```ts
process.env.HOME; // error: Cannot find name 'process' — @types/node is installed but not loaded
```

`types` defaults to `[]`, so installed `@types/*` packages are not loaded automatically. List what
the project uses: `"types": ["node"]`. Don't use `["*"]` unless you want every `@types` package in
`node_modules` in scope.

### Rejected options

7.0 fails on `baseUrl`, `moduleResolution: node10` and the other removed options, and the error
names it ("Option 'baseUrl' has been removed"). Replace `baseUrl` + `paths` with `paths` alone
(resolved relative to the tsconfig) or package `imports`; move resolution to `nodenext` or `bundler`.

### Both `tsc` and a bundler emitting

Running `tsc` with an `outDir` **and** letting Vite/esbuild build produces two competing outputs.
Pick one emitter: bundler emits → `tsc` gets `"noEmit": true`; `tsc` emits → the bundler consumes its
output or you don't run `tsc` for emit.

### `enum`/`namespace`/parameter properties under a type-stripping runtime

```ts
enum Color { Red, Green } // emits runtime code — breaks Node type-stripping
```

If the runtime only strips types, these fail. Turn on `erasableSyntaxOnly` so the compiler flags them,
and prefer a `const` object + union, or explicit field assignment.

### `skipLibCheck: false` "to be safe"

Type-checking every `.d.ts` in `node_modules` is slow and surfaces errors in *dependencies* you cannot
fix. `skipLibCheck: true` checks *your* code, not the ecosystem's.

### Committing `tsc --init`'s giant commented file

The generated `tsconfig.json` is a wall of commented-out options that hides what is actually set. Start
from the small explicit base instead.

## Testing

### Type tests that no checker runs

```ts
// user.test.ts — run with `vitest run --typecheck`
expectTypeOf(parse(raw)).toEqualTypeOf<User>(); // wrong type? still green
```

In a `.test.ts`, nothing checks this assertion unless `tsc` covers the test file — see
[`type-tests.md`](type-tests.md#which-checker-runs-them).

### An assignability matcher against an `any` value

```ts
const result: any = getThing();
expectTypeOf(result).toExtend<User>(); // PASSES even though it tests nothing
```

`any` is assignable to every type, so `toExtend` passes; `toEqualTypeOf` and `.toBe*()` reject it. See
[`type-tests.md`](type-tests.md#the-any-trap).

### A type test that cannot fail

```ts
expectTypeOf(x).toExtend<unknown>(); // everything is assignable to unknown
```

If the asserted type is so wide nothing could violate it, the test proves nothing. Assert the *exact*
type with `toEqualTypeOf`, and confirm the test goes red when you deliberately break the type once.
`toExtend` is one-way assignability — use it only when you mean "assignable to".

### Only testing the value, when the product is the type

```ts
test('Pretty type works', () => {
  expect(prettify({ a: 1 })).toEqual({ a: 1 }); // runtime identity — says nothing about the type
});
```

For a utility/derived/generic type, the runtime value is often unchanged — the whole point is the
*type*. Add `expectTypeOf` assertions, or the refactor that breaks the type ships silently.

### Skipping the rejection cases — or letting them run

```ts
// @ts-expect-error — must reject an unknown role
setRole('superuser'); // at top level, this call also executes when the test file loads
```

Testing only that valid input is accepted misses half the contract: assert that invalid input is
*rejected*. `@ts-expect-error` suppresses only the type error, so put rejection cases in a never-called
function — `tsc` checks them, nothing runs them. Give each a reason; if the line stops erroring, update
the test, don't switch to `@ts-ignore`.

### Testing implementation details of a type instead of its contract

Asserting the intermediate shape of a mapped type, rather than the final type a consumer sees, makes
the test brittle to internal refactors that don't change behavior. Assert the type at the boundary the
consumer uses.
