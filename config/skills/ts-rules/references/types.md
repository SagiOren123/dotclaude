# Types

## Annotate the boundary, infer the interior

Inference is usually more accurate than what you would write, and it does not drift. Annotate the
places other code depends on the type being fixed:

- **Function parameters**: there is no value to infer them from.
- **Public / exported return types**: a change inside the function that alters the return type is a
  compile error *in the function*, not a surprise at every call site.
- **Exported values / module constants**: the contract you publish.

Leave to inference locals assigned once, short internal return types, literals whose element type is
obvious, and callback parameters the context already types (`['a', 'bb'].map((s) => s.length)`: `s`
is `string`). An annotation that restates inference is noise kept in sync by hand:

```ts
const names: string[] = users.map((u): string => u.name); // both annotations are noise
```

Two interior cases where annotating the return type pays even when the function is not exported:

- **Recursive functions**: inference cannot resolve a type that refers to itself.
- **A union you want enforced**: a branch that forgets a variant fails in the function, instead of
  inference quietly widening the union.

```ts
function classify(n: number): 'neg' | 'zero' | 'pos' {
  if (n < 0) return 'neg';
  if (n === 0) return 'zero';
  return 'pos';
}
```

## `any` vs `unknown` at the edge

`any` disables checking for the value *and everything derived from it*, so one `any` at a boundary
untypes every consumer:

```ts
async function load(): Promise<any> {        // ← the leak
  return fetch('/api/user').then((r) => r.json());
}
const user = await load();
user.emial;                                  // no error — `any` disabled the check
```

`noImplicitAny` (in `strict`) bans the accidental one; a deliberate one needs a comment saying why.
`unknown` accepts anything and allows nothing until you narrow it: the type for `JSON.parse`, `catch`
variables (`useUnknownInCatchVariables` makes them `unknown`), and any third-party value typed `any`.
Parse it at the boundary ([errors-and-values.md](errors-and-values.md#parse-dont-validate)).

## Narrow types, narrowed by guards

Prefer the narrowest type that still admits every legal value:
`type Method = 'GET' | 'POST' | 'PUT' | 'DELETE'`, not `string`, so `request('PATCH', '/x')` fails at
the call instead of at runtime.

An `as` on a union is a narrowing you skipped, and it lies:

```ts
function firstChar(x: string | undefined) {
  return (x as string)[0]; // crashes when x is undefined; narrow with `if (x)` instead
}
```

## Discriminated unions and `never`

Give every member of a union a common literal property. Testing it narrows the whole object, and each
variant carries only the fields that variant has, so illegal states cannot be written:

```ts
type FetchState =
  | { status: 'loading' }
  | { status: 'ok'; data: Data }
  | { status: 'error'; error: LoadError };
```

The boolean-soup alternative admits every contradiction:

```ts
interface State { isLoading: boolean; isError: boolean; data?: Data; error?: Error }
// isLoading && isError, data while isError, …
```

If two booleans can never both be true, they are one union.

A fully narrowed union is `never`, which makes exhaustiveness free: a new member becomes a compile
error at every place that must handle it.

```ts
function assertNever(x: never): never {
  throw new Error(`Unhandled: ${JSON.stringify(x)}`);
}
switch (state.status) {
  case 'loading': /* … */ break;
  case 'ok': /* … */ break;
  case 'error': /* … */ break;
  default: assertNever(state); // adding a status makes this a compile error
}
```

`const _: never = x` in the default branch does the same without a helper.

## Index access under `noUncheckedIndexedAccess`

```ts
const first = list[0];
first.name; // error: first is `T | undefined`
```

The flag doing its job: the array may be empty, the record key missing. Handle the `undefined`
(`if (!first) …`, `?? fallback`); `!` puts the crash back.

## Brands for nominal IDs

When two values are both `string` (or `number`) at runtime but must not mix, brand them:

```ts
type Brand<T, B extends string> = T & { readonly __brand: B };
type UserId = Brand<string, 'UserId'>;
type OrderId = Brand<string, 'OrderId'>;

declare function charge(order: OrderId): void;
declare const userId: UserId;
// @ts-expect-error — UserId is not OrderId
charge(userId);
```

The phantom property exists only in the type system. A plain alias or a JSDoc tag is erased and stops
nothing:

```ts
/** User id */ type UserId = string;
/** Order id */ type OrderId = string;
charge(userId); // compiles — both are just string
```

Use one shared `Brand` helper; [Parse, don't validate](errors-and-values.md#parse-dont-validate)
says where a branded value is created.

## `interface` vs `type`

- **`interface`** for an object shape that is part of a public API or may be extended or implemented.
  Interfaces **declaration-merge**: two `interface Foo` in scope combine, which is what augmenting a
  library type wants and exactly what an accidental duplicate does not.
- **`type`** for unions, intersections, tuples, function types, and mapped/conditional types. It cannot
  be reopened, which is usually a feature.
- Neither is faster or more correct for a plain object. Modeling one concept as both (an `interface
  User` in one file, a `type User` in another) invites drift and merge surprises.
- **`interface B extends A`** reports a conflicting property at the declaration; **`A & B`** silently
  makes it `never`, which surfaces later and further away. Prefer `extends` when both sides are
  object shapes.
- **`Record<'a' | 'b', number>`** requires both keys; an open index signature
  (`{ [k: string]: number }`, or `Record<string, number>`) requires none.
- **`a?: string` may be omitted; `a: string | undefined` must be present.** Under
  `exactOptionalPropertyTypes`, `a?: string` also rejects an explicit `undefined`
  ([tsconfig.md](tsconfig.md#what-strict-leaves-off)).

## The weird parts

Each produces a "why is this an error / why is this NOT an error" moment. Knowing its name stops you
reaching for `as` to make it go away.

- **Excess property checks.** Object types are open: a value with extra properties is assignable to a
  type that lists fewer. Except a **fresh** object literal assigned directly, where extras are an
  error, to catch typos:

  ```ts
  interface Options { width: number }
  const a: Options = { width: 1, height: 2 };  // error — excess property on a fresh literal
  const tmp = { width: 1, height: 2 };
  const b: Options = tmp;                      // OK — tmp is stale; the check doesn't apply
  const c = { width: 1, height: 2 } as Options; // silences the typo-catcher
  ```

  The error says `height` isn't on `Options`: a typo, or a wrong type. `as` hides which. If the extra
  property is intentional, widen the type.
- **`Object.keys(obj)` is `string[]`**, not `(keyof T)[]`, because `obj` may carry extra keys at
  runtime. Narrowing it to `keyof T` is genuinely unsound: a commented cast or helper.
- **Evolving `any`.** `let x;` with no type and no initializer, or `const xs = [];`, starts as an
  evolving `any`. Under `noImplicitAny` (so under `strict`) the compiler follows each write: `x` reads
  as `number` after `x = 1` and as `string` after `x = 'a'`, and `xs` becomes `number[]` after
  `xs.push(1)`. Every read is checked, but against whatever the last write made it, so a stray
  assignment changes the type without an error. (Without `noImplicitAny` the same declaration is plain
  `any`.) Annotate or initialize.
- **`{}` is any non-nullish value**: `1`, `'x'`, `[]`, and `{ a: 1 }` all satisfy it, so
  `function handle(payload: {})` accepts nearly anything.
- **Type world vs value world.** `type` and `interface` live in the type world; a `class` or an `enum`
  is both a value and a type (a class is its instance type and its constructor). "X refers to a value
  but is being used as a type" means the worlds were mixed; type-level `typeof v` crosses from value to
  type.
- **`this`.** A standalone function's `this` depends on how it is called; an arrow closes over the
  enclosing one, which is why callbacks are usually arrows. Type a function that relies on a specific
  `this` with an explicit `this` parameter (`function handler(this: Button, e: Event)`): a bare call
  `handler(e)` is then an error, and so is passing it where the callback type declares a different
  `this`. A callback type with no `this` parameter (most APIs) checks nothing: bind the function or
  wrap it in an arrow.
- **`void` is loose on purpose.** A function typed `() => void` may return a value, and callers must
  not read it. That is what lets `arr.forEach((x) => list.push(x))` type-check although `push`
  returns a number. Do not "fix" it to `() => undefined`.
- **Literal widening.** `let x = 'GET'` is `string`; `const x = 'GET'` is `'GET'`; but
  `const obj = { method: 'GET' }` widens `method` to `string`, because the object is mutable.
  `as const` freezes the whole literal ([assertions.md](assertions.md#as-const)).
