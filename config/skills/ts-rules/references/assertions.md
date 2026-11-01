# Assertions and suppressions

Three tools that look interchangeable and are not; the difference is what each does to the checker
and to the resulting type.

| Tool | Checks the value? | Resulting type |
|---|---|---|
| `const x: T = v` (annotation) | yes | `T` (widened to the annotation) |
| `const x = v satisfies T` | yes | the **narrow inferred** type of `v` |
| `const x = v as const satisfies T` | yes | the **frozen, deeply `readonly`** literal type of `v` |
| `const x = v as T` | **no** | `T` (you asserted it) |

## Annotation — check and widen

An annotation is the right tool whenever the widened type is what you want:

- a value you will **reassign** to another member of the type: `let status: Status = 'idle'`.
- an empty or growing **seed** whose element type inference can't see yet: `const xs: Item[] = []`.
- a plain **contract** whose narrower detail (keys, exact literals) you never read afterwards.

`satisfies` in the first two cases checks the initializer and leaves the variable with the
initializer's own inferred type:

```ts
let status = 'idle' satisfies Status; // type is `string`: a `let` widens
status = 'bogus';                     // compiles — nothing guards the reassignment

const xs = [] satisfies Item[];       // type is never[]: you can't push an Item
```

## `satisfies` — check without widening

`satisfies` validates `v` against `T` and leaves `v` with its precise inferred type, so you keep the
detail an annotation would widen away:

```ts
const routes: Record<string, string> = { home: '/', about: '/about' };
routes.hom; // no error — the annotation widened the keys away

const config = {
  api: { url: '/api', retries: 3 },
  cdn: { url: '/cdn', retries: 0 },
} satisfies Record<string, { url: string; retries: number }>;

config.api.retries; // number, and the keys are known: config.api / config.cdn autocomplete
config.nope;        // compile error
```

## `as const satisfies` — freeze and check the shape

`satisfies` alone still lets a mutable object widen its values (`retries: 3` stays `number`). For a
value frozen to its literals *and* checked against a shape (a lookup table you derive types from, a
closed route/config/event map), `as const` freezes first and `satisfies` then verifies the frozen
value:

```ts
type Route = { path: string; auth: boolean };

const ROUTES = {
  home: { path: '/', auth: false },
  admin: { path: '/admin', auth: true },
} as const satisfies Record<string, Route>;

ROUTES.admin.path;                    // literal '/admin', not `string`
ROUTES.nope;                          // compile error — key checked by satisfies
type RouteName = keyof typeof ROUTES; // 'home' | 'admin'
```

Order matters: `as const satisfies T`, never `satisfies T as const`.

A bare `satisfies` does not widen every property. A fresh literal **survives** when the contextual
property type is a union that contains it, and **widens** when it is a bare primitive. `boolean` is
`true | false`, a union:

| Property | Contextual type | bare `satisfies` | `as const satisfies` |
|---|---|---|---|
| `auth: true` | `boolean` (= `true \| false`) | `true` — **kept** | `true` |
| `path: '/admin'` | `string` | `string` — widened | `'/admin'` |
| `retries: 3` | `number` | `number` — widened | `3` |

So `as const` buys the string and number literals and the deep `readonly`; it is not what keeps
`auth` narrow.

## `as const`

The assertion that is almost always right, because it only narrows what is already there: string and
number literals stay literal, arrays become `readonly` tuples, objects become deeply `readonly`. It is
how a value becomes a reliable source of truth to [derive types from](generics.md#derive-dont-restate).

## `as` — override, verify nothing

`as` checks nothing at runtime and little at compile time (it only allows casts between related types,
unless you go through `unknown`). Legitimate uses are narrow: a DOM element whose tag you know,
narrowing `unknown` after your own runtime check. Every use needs a comment stating what you know that
the compiler doesn't.

```ts
// Justified — we control this element and know its tag:
const canvas = document.getElementById('c') as HTMLCanvasElement;

// Not justified — asserts, checks nothing; a wrong shape crashes later:
const user = JSON.parse(raw) as User;
```

**`as any`** is not a cast but an off switch, and it spreads to everything derived from the expression:
`(obj as any).whatever = 1` disables checking for the whole expression. **`as unknown as T`** at least
keeps the target typed; needing it means the boundary is genuinely unsound. Say so in a comment and
isolate it.

## The non-null assertion `!`

`x!` asserts `x` is not `null`/`undefined`, removing a check the compiler wanted:

```ts
const first = items.find((x) => x.id === id)!; // crashes when nothing matches
```

Handle the miss. Keep `!` for what control flow guarantees and the compiler cannot see, with a
comment:

```ts
const el = document.getElementById('root')!; // mounted in index.html, always present
```

## Suppressions

| Directive | Effect | Verdict |
|---|---|---|
| `// @ts-expect-error <reason>` | Suppresses the error on the next line **and errors if there is none** | Use this |
| `// @ts-ignore` | Suppresses the error on the next line, silently | Avoid |
| `// @ts-nocheck` | Turns off checking for the **entire file** | Never in new code |

`@ts-expect-error` is self-cleaning. The day the cause is fixed (a dependency ships correct types, you
refactor the call), the directive itself becomes an error ("Unused '@ts-expect-error' directive") and
forces its removal. `@ts-ignore` asserts nothing: once the real bug is fixed it stays, silently
suppressing the next error to appear on that line, which may be a genuine one. Always give the reason:

```ts
// @ts-expect-error — upstream types wrong until lib@>=3.2 (issue #481)
legacyApi.doThing(payload);
```

When suppression is legitimate (Pocock's three):

1. **You know more than TypeScript**: a verified runtime invariant the type system cannot express.
   Often better solved with a type predicate or an `as` on a narrowed value; a commented suppression is
   honest when those don't fit.
2. **TypeScript or a dependency's types are wrong**: suppress at the call, link the upstream issue,
   and delete it when the fix lands (which `@ts-expect-error` forces).
3. **You are testing a type error on purpose**: in tests the directive *is* the assertion that a misuse
   is rejected ([tests.md](tests.md#rejection-tests)).

Not legitimate: suppressing an error because you don't understand it. Reproduce it in a scratch file,
name it ([types.md](types.md#the-weird-parts)), and fix the type. `@ts-nocheck` on a file you "don't
have time to fix" is the same failure at file scale.
