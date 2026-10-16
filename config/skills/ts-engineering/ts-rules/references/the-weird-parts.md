# The Weird Parts

Total TypeScript ch 12. The behaviors that produce "why is this an error / why is this NOT an error"
moments. Knowing the name of each stops you from reaching for `as` to make it go away.

## Excess property checks (fresh vs stale objects)

TypeScript normally uses structural typing: an object with *extra* properties is assignable to a type
that wants fewer. **Except** for a **fresh** object literal assigned directly — there, extra
properties are an error, to catch typos:

```ts
interface Options { width: number }

const a: Options = { width: 1, height: 2 };  // ERROR — excess property on a fresh literal
const tmp = { width: 1, height: 2 };
const b: Options = tmp;                        // OK — tmp is "stale", excess check doesn't apply
```

This is not inconsistency; it is a targeted typo-catcher on literals. If the extra property is
intentional, widen the type or go through a variable — do not `as` past it.

## Open vs closed object types

Object types are **open** (a value may have more properties than the type lists) — which is why the
stale case above type-checks. Consequences worth remembering: iterating `Object.keys(obj)` gives
`string[]`, **not** `(keyof T)[]`, because `obj` may have extra keys at runtime. That `keyof`
narrowing you wanted needs a deliberate cast or a helper — and it is genuinely unsound, so comment it.

## The evolving `any`

A variable declared with no type and no initializer (`let x;`), or an empty array (`const xs = [];`),
starts as an **evolving `any`**. Under `noImplicitAny` — so under `strict` — the compiler follows each
write: `x` reads as `number` after `x = 1` and as `string` after `x = 'a'`, and `xs` becomes `number[]`
after `xs.push(1)`. Every read is checked, but against whatever the last write made it, so a stray
assignment changes the type without an error. (Without `noImplicitAny` the same declaration is plain
`any`.) Annotate or initialize; don't rely on evolution.

## The empty object type `{}`

`{}` does **not** mean "an empty object." It means "any non-null, non-undefined value" — `1`, `'x'`,
`[]`, and `{ a: 1 }` all satisfy `{}`. It is almost never what you want. For "an object with unknown
shape" use `Record<string, unknown>`; for "any value" use `unknown`.

## Type world vs value world

Some names live in the **value** world (variables, functions), some in the **type** world
(`type`, `interface`), and some in **both** (a `class` and an `enum` create a value *and* a type;
`namespace` too). `typeof v` (type world) reads a value's type; `keyof T` operates on a type. Mixing
them up produces "X refers to a value but is being used as a type" (or the reverse). A `class` can be
used as a type (its instance type) and as a value (the constructor) — that dual nature is why classes
"cross between worlds."

## `this` in functions

A standalone function's `this` is not what you think — it depends on how it is called. Arrow functions
have no `this` of their own (they close over the enclosing one), which is why callbacks are usually
arrows. When a function relies on a specific `this`, type it with an explicit `this` parameter:
`function handler(this: Button, e: Event) { … }`. Calling it bare (`handler(e)`) is then a compile
error, and so is passing it where the callback type declares a different `this`. A callback type with
no `this` parameter — most APIs — does not check it: bind the function or wrap it in an arrow.
