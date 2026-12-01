# Types

## Annotate the boundary, infer the interior

Annotate function parameters, exported return types and exported values: a change inside a function that alters its return type then fails *in the function*, not at every call site. Locals assigned once, short internal returns and callback parameters the context types (`['a', 'bb'].map((s) => s.length)`) are left to inference; an annotation that restates inference is kept in sync by hand. Two interior cases where a return annotation pays: a recursive function, and a union you want enforced so a forgotten branch fails in the function instead of widening the union.

## `any` vs `unknown`

`any` untypes the value and everything derived from it, so one `any` at a boundary untypes every consumer:

```ts
async function load(): Promise<any> { return fetch('/api/user').then((r) => r.json()); }
(await load()).emial; // no error
```

`unknown` accepts anything and allows nothing until narrowed: the type for `JSON.parse`, `catch` variables, and any third-party value typed `any`. Parse it at the boundary ([Errors and values](errors-and-values.md)).

## Narrow types, and unions over booleans

The narrowest type that admits every legal value: `type Method = 'GET' | 'POST' | 'PUT' | 'DELETE'`, not `string`, so `request('PATCH', '/x')` fails at the call. Each variant of the union carries only its own fields. Exhaustiveness check in the default branch: `const _: never = state` (or an `assertNever(x: never): never` helper), so a new member is a compile error everywhere it must be handled.

## Brands

```ts
type Brand<T, B extends string> = T & { readonly __brand: B };
type UserId = Brand<string, 'UserId'>;
type OrderId = Brand<string, 'OrderId'>;
declare function charge(order: OrderId): void;
declare const userId: UserId;
// @ts-expect-error — UserId is not OrderId
charge(userId);
```

A plain alias (`type UserId = string`) or a JSDoc tag is erased and stops nothing. Use one shared `Brand` helper.

## Constructive types

Build the type from parts that are all legal, instead of a loose type plus a check every caller repeats:

```ts
type NonEmpty<T> = [T, ...T[]];
const isNonEmpty = <T>(xs: T[]): xs is NonEmpty<T> => xs.length > 0;

function newestSession(sessions: NonEmpty<Session>): Session {
  return sessions[0]; // no `!`, no "never happens" throw
}

type TimeRange = { start: Date; durationMs: number }; // end before start cannot be written; durationMs >= 0 is still checked at parse
type Pairs<T> = [T, T][];                              // even length by construction
```

Strengthen only where the loose type forces a lie at a use site: a `!`, `xs[0] as T`, or a throw that "should never happen". `sum(xs: number[])` stays `number[]`, because every operation on it is total. Weakening the result (`Session | undefined`) is the other honest signature.

## Object shapes

- `interface` declaration-merges: two `interface Foo` in scope combine, which augmenting a library type wants and an accidental duplicate does not. `type` cannot be reopened.
- `interface B extends A` reports a conflicting property at the declaration; `A & B` silently makes it `never`, which surfaces later and further away.
- `a?: string` may be omitted; `a: string | undefined` must be present. Under `exactOptionalPropertyTypes`, `a?: string` also rejects an explicit `undefined`.

## The weird parts

Name the error before reaching for `as`:

- **Excess property check.** Only a *fresh* object literal assigned directly rejects extra keys; the same object through a variable passes. `as` silences the typo-catcher. A real extra key means the type should be wider.
- **`Object.keys(obj)` is `string[]`**, because `obj` may carry extra keys at runtime. Narrowing it to `keyof T` is genuinely unsound: when you narrow it, use a commented cast or a helper.
- **Evolving `any`.** `let x;` or `const xs = []` follows each write, so a stray assignment changes the type without an error. Annotate or initialize.
- **Type vs value.** "X refers to a value but is being used as a type": the worlds were mixed; `typeof v` crosses from value to type. A `class` or `enum` is both.
- **`this`.** A callback type with no `this` parameter checks nothing: bind or wrap in an arrow. Type a `this`-dependent function with an explicit `this` parameter.
- **`void` is loose on purpose.** `() => void` may return a value callers must not read; that is why `arr.forEach((x) => list.push(x))` compiles. Leave it as `void`: `() => undefined` would reject those callbacks.
- **Literal widening.** `const obj = { method: 'GET' }` widens `method` to `string`; `as const` freezes the whole literal.
