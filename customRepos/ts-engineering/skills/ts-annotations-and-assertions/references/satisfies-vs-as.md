# annotate vs `satisfies` vs `as`

Total TypeScript ch 11. Three tools that look interchangeable and are not. The difference is **what
each does to the checker and to the resulting type.**

| Tool | Checks the value? | Resulting type |
|---|---|---|
| `const x: T = v` (annotation) | yes | `T` (widened to the annotation) |
| `const x = v satisfies T` | yes | the **narrow inferred** type of `v` |
| `const x = v as const satisfies T` | yes | the **frozen, deeply `readonly`** literal type of `v` |
| `const x = v as T` | **no** | `T` (you asserted it) |

## Annotation — check and widen

```ts
const method: 'GET' | 'POST' = 'GET'; // checked; type is the union, not the literal 'GET'
```

Use when you want the value to *be* the annotated type and don't need anything narrower. An annotation
is not the weak option — it is the *right* option whenever the widened type is what you actually want:

- a value you will **reassign** to another member of the type (`let status: Status = 'idle'`),
- an empty or growing **seed** whose element type inference can't see yet (`const xs: Item[] = []`),
- a plain **contract** where you never touch narrower detail (keys, exact literals) afterwards.

Reach for `satisfies` only when you would otherwise *lose something you need* — read the next section
for exactly what that something is. Don't cargo-cult `satisfies` onto every literal.

## `satisfies` — check without widening

`satisfies` validates `v` against `T` but leaves `v` with its precise inferred type. You get the
error-checking of an annotation and keep literal detail:

```ts
type Config = Record<string, { url: string; retries: number }>;

const config = {
  api: { url: '/api', retries: 3 },
  cdn: { url: '/cdn', retries: 0 },
} satisfies Config;

config.api.retries;   // number, but the KEYS are known: config.api / config.cdn autocomplete
config.nope;          // compile error — key doesn't exist (an annotation `: Config` would allow it)
```

The classic win: `const palette = { primary: '#000', accent: '#f0f' } satisfies Record<string,
string>` keeps `palette.primary` as a known key while still enforcing the value shape. Annotating with
`: Record<string, string>` would lose the specific keys.

So the choice between annotation and `satisfies` is not "worse vs better" — it is "do I want the
widened type or the narrow one?" If you never use the narrow keys/literals, the annotation is simpler
and reads as the contract; if you do, `satisfies` is the only one that keeps them.

## `as const satisfies` — freeze *and* check the shape

`satisfies` alone still lets a mutable object widen its values (`retries: 3` stays `number`). When you
want the value **frozen to its literals** *and* checked against a shape — a lookup table you derive
types from, a closed route/config/event map — combine them. `as const` freezes first, `satisfies`
then verifies the frozen value fits:

```ts
type Route = { path: string; auth: boolean };

const ROUTES = {
  home: { path: '/', auth: false },
  admin: { path: '/admin', auth: true },
} as const satisfies Record<string, Route>;

ROUTES.admin.path;        // literal '/admin', not `string` (frozen by as const)
ROUTES.nope;              // compile error — key checked by satisfies
type RouteName = keyof typeof ROUTES; // 'home' | 'admin'
```

Order matters: `as const satisfies T`, never `satisfies T as const`. A bare `satisfies` here would
leave `path` as `string`; a bare `as const` would skip the shape check.

### Which properties a bare `satisfies` actually widens

Not all of them — and the exception surprises people. A fresh literal **survives** when the
contextual property type is a **union that contains it**, and **widens** when it is a bare
primitive. `boolean` is `true | false`, so it is a union:

| Property | contextual type | bare `satisfies` | `as const satisfies` |
|---|---|---|---|
| `auth: true` | `boolean` (= `true \| false`) | `true` — **kept** | `true` |
| `path: '/admin'` | `string` | `string` — widened | `'/admin'` |
| `retries: 3` | `number` | `number` — widened | `3` |

So in `ROUTES` above, `as const` is what buys you the literal `path` and the deep `readonly` — it is
**not** what keeps `auth` narrow, because `boolean` already does that. Reach for `as const satisfies`
for the freeze and the string/number literals, not on the assumption that a bare `satisfies` widens
everything.

## `as` — override, verify nothing

`as` tells the compiler "trust me, this is `T`." It checks nothing at runtime and little at compile
time (it only allows casts between related types unless you go through `unknown`). Legitimate uses are
narrow: a DOM element you know the tag of, narrowing `unknown` after your own runtime check, a
const-assertion. Every use needs a comment stating what you know that the compiler doesn't.

```ts
// Justified — we control this element and know its tag:
const canvas = document.getElementById('c') as HTMLCanvasElement;

// NOT justified — this is a lie waiting to crash:
const user = JSON.parse(raw) as User; // no validation; use unknown + a schema instead
```

**`as any` and `as unknown as T`** disable checking entirely / force an unrelated cast. They are
modeling failures, not tools. If you need `as unknown as T`, the boundary is genuinely unsound — say
so in a comment and isolate it.

## The non-null assertion `!`

`x!` asserts `x` is not `null`/`undefined`. Same category as `as`: it removes a check the compiler
wanted. Prefer narrowing (`if (x)`) or a default (`x ?? fallback`). Reserve `!` for cases the
control flow truly guarantees but the compiler cannot see, with a comment.

```ts
const el = document.getElementById('root')!; // comment: mounted in index.html, always present
```

## `as const` — the good assertion

`as const` is the exception that is almost always right. It freezes a literal to its narrowest, deeply
`readonly` form: string/number literals stay literal, arrays become `readonly` tuples, objects become
`readonly`. It is how you make a value a reliable source of truth to derive types from:

```ts
const ROLES = ['admin', 'editor'] as const; // readonly ['admin', 'editor']
type Role = (typeof ROLES)[number];          // 'admin' | 'editor'

const ROUTES = { home: '/', about: '/about' } as const; // readonly, literal values
```

Unlike `as T`, `as const` never lies — it only narrows what is already there.
