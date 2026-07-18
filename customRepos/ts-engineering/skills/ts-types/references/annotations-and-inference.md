# Annotations and Inference

Total TypeScript ch 4; Handbook "Everyday Types". The governing idea: **TypeScript infers well —
annotate the contracts, let it infer the rest.**

## Annotate the boundary, infer the interior

Inference is not a fallback; it is usually more accurate than what you would write, and it does not
drift. Annotate the places other code depends on the type being fixed:

- **Function parameters** — always. There is no value to infer them from.
- **Public / exported return types** — annotate them, so a change inside the function that alters the
  return type is a compile error *in the function*, not a surprise at every call site.
- **Exported values / module constants** — annotate the contract you are publishing.

Let inference handle:

- Local variables assigned once (`const total = a + b` needs no `: number`).
- Private/internal return types where the body is short and the type reads off it.
- Array/object literals whose element type is obvious.

```ts
// Annotate the contract:
export function toSlug(input: string): string {
  const slug = input.trim().toLowerCase().replace(/\s+/g, '-'); // infer the local
  return slug;
}
```

An annotation that restates the inferred type is noise: `const name: string = user.name` adds nothing
and has to be maintained.

Two interior cases where annotating the return type pays even when the function is not exported:

- **Recursive functions** — inference cannot resolve a type that refers to itself; annotate the return.
- **A union you want enforced** — annotate `: SyncResult | null` so a branch that forgets to return a
  variant is a compile error in the function, instead of inference quietly widening the union.

```ts
// enforced union: a missing branch fails here, not at the call site
function classify(n: number): "neg" | "zero" | "pos" {
  if (n < 0) return "neg";
  if (n === 0) return "zero";
  return "pos";
}
```

Everywhere else, an explicit return type on an internal helper whose body reads off the type is the
same noise as restating a local — let `tsc` pick it up.

## Contextual typing — inference from position

TypeScript infers a value's type from *where it is used*. A callback passed to `arr.map` gets its
parameter type from the array; an object assigned to a typed variable gets checked against that type.
Lean on it — do not annotate a callback parameter the context already types.

```ts
const lengths = ['a', 'bb'].map((s) => s.length); // s is string, inferred from the array
```

## `any` vs `unknown` at the edge

Both mean "I don't know the type." Only `unknown` keeps you honest.

- **`any`** disables checking for the value *and everything derived from it*. It is contagious: one
  `any` at an API boundary silently untypes the code that consumes it. `noImplicitAny` (in `strict`)
  bans the *accidental* one; the *deliberate* one needs a comment saying why.
- **`unknown`** accepts anything but lets you do nothing with it until you **narrow**. It is the
  correct type for `JSON.parse`, `catch` variables (`useUnknownInCatchVariables` makes them
  `unknown`), and any third-party value typed `any`.

```ts
const data: unknown = JSON.parse(raw);
if (isUser(data)) {            // narrow with a type predicate or a schema
  console.log(data.email);     // now safe
}
```

## Nominal / branded types — `UserId` ≠ `OrderId`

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

Runtime value is unchanged; the phantom property exists only in the type system. Prefer a shared
`Brand` helper over ad-hoc intersections. Prove separation with `expectTypeOf` and/or
`@ts-expect-error` (see ts-testing). A comment that says "this is a user id" is not a brand.
Validate untrusted input with a schema (Zod, Valibot) and derive the type from the schema — one
source of truth, runtime and compile time agree.

## `void` vs `undefined`

`void` is the return type of a function whose value you should ignore — and it is deliberately loose:
a function typed `() => void` may return a value, and callers must not read it. This is what lets
`arr.forEach(x => list.push(x))` type-check even though `push` returns a number. Do not "fix" it to
`() => undefined`; that breaks the pattern.

## Literal widening — why `as const` exists

An inferred `let` widens: `let x = 'GET'` is `string`, not `'GET'`. A `const` primitive stays narrow:
`const x = 'GET'` is `'GET'`. But `const obj = { method: 'GET' }` widens `method` to `string` again,
because the object is mutable. **`as const`** freezes the whole literal to its narrowest, deeply
`readonly` form — the tool for config objects, discriminant tables, and tuples. Full treatment:
`../~/gitClones/dotclaude/customRepos/ts-engineering/skills/ts-annotations-and-assertions/references/satisfies-vs-as.md`.
