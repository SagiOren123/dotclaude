# annotate vs `satisfies` vs `as`

Total TypeScript ch 11. Three tools that look interchangeable and are not. The difference is **what
each does to the checker and to the resulting type.**

| Tool | Checks the value? | Resulting type |
|---|---|---|
| `const x: T = v` (annotation) | yes | `T` (widened to the annotation) |
| `const x = v satisfies T` | yes | the **narrow inferred** type of `v` |
| `const x = v as T` | **no** | `T` (you asserted it) |

## Annotation — check and widen

```ts
const method: 'GET' | 'POST' = 'GET'; // checked; type is the union, not the literal 'GET'
```

Use when you want the value to *be* the annotated type and don't need anything narrower.

## `satisfies` — check without widening (the default)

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
