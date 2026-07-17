# ts-annotations-and-assertions Anti-Patterns

## `as` used to validate untrusted input

```ts
const user = JSON.parse(body) as User; // ← asserts, checks nothing; wrong shape crashes later
```

`as` performs no runtime check. For external data (HTTP, JSON, `localStorage`) parse into `unknown`
and validate with a schema (Zod/Valibot), deriving the type from the schema. `as` on a boundary is a
lie the compiler cannot catch.

## Annotating where `satisfies` was wanted (losing the narrow type)

```ts
const routes: Record<string, string> = { home: '/', about: '/about' };
routes.hom; // no error — the annotation widened the keys away
```

`satisfies Record<string, string>` would check the values *and* keep `home`/`about` as known keys, so
`routes.hom` is a compile error. Reach for `satisfies` when you want the check without losing detail.

## `satisfies` where a plain annotation was wanted (cargo-culting)

```ts
let status = 'idle' satisfies Status; // now can't reassign: type is 'idle', not Status
status = 'loading';                   // error — 'idle' has no room for other members
```

`satisfies` keeps the *narrow* type, which is wrong when you need the widened one — a `let` you
reassign, an empty seed you grow (`const xs = [] satisfies Item[]` infers `never[]`), or a plain
contract. "`satisfies` over `as`" does not mean "`satisfies` over annotation." Use the annotation when
you want the value to *be* the type; reach for `satisfies` only to keep detail you'd otherwise lose.

## `as any` to "make the error go away"

```ts
(obj as any).whatever = 1; // disables checking for the whole expression
```

`as any` is not a cast, it is an off switch, and it spreads to everything derived from the expression.
If you truly need to escape the type system at one point, `as unknown as T` at least keeps the target
typed — and even that should be rare and commented.

## Bare `@ts-ignore` (and `@ts-nocheck`)

```ts
// @ts-ignore
doThing(payload); // suppresses today's error AND every future error on this line
```

Use `// @ts-expect-error <reason>` — it fails the build once the underlying issue is fixed, so it
cannot outlive its purpose. `@ts-nocheck` disables an entire file and hides real bugs; never add it to
new code.

## Non-null `!` covering a real possibility of `undefined`

```ts
const first = items.find((x) => x.id === id)!; // crashes when nothing matches
first.name;
```

`.find` can return `undefined`; `!` asserts it can't. Handle the miss (`if (!first) …` or `?? default`).
Reserve `!` for cases control flow guarantees but the compiler can't see, with a comment.

## `as` past an excess-property error instead of understanding it

```ts
const opts = { width: 1, height: 2 } as Options; // silences the typo-catcher
```

The excess-property error was telling you `height` isn't on `Options` — maybe a typo, maybe the type
is wrong. `as` hides which. Fix the type or the key; see `references/the-weird-parts.md`.

## Using `{}` for "an object"

```ts
function handle(payload: {}) {} // accepts 1, 'x', [] — anything non-nullish
```

`{}` is "any non-null value," not "an empty/any object." Use `Record<string, unknown>` for an object
of unknown shape, `unknown` for any value.
