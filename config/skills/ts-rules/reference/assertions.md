# Assertions

| Tool | Checks the value? | Resulting type |
|---|---|---|
| `const x: T = v` | yes | `T` |
| `v satisfies T` | yes | the narrow inferred type of `v` |
| `v as const satisfies T` | yes | the frozen, deeply `readonly` literal type |
| `v as T` | **no** | `T`, asserted |

- `satisfies` on a `let` or an empty seed is wrong: `let s = 'idle' satisfies Status` is `string`, so `s = 'bogus'` compiles; `[] satisfies Item[]` is `never[]`.
- An annotation widens what you read later: `const routes: Record<string, string> = { home: '/' }` lets `routes.hom` pass.
- `as const satisfies T`, never `satisfies T as const`. Bare `satisfies` keeps a literal only where the contextual type is a union containing it (`auth: true` against `boolean`); against bare `string`/`number` it widens.
- A justified `as`: a DOM element whose tag you control (`getElementById('c') as HTMLCanvasElement`), or `unknown` after your own runtime check. `JSON.parse(raw) as User` checks nothing and crashes later.
- `as any` is an off switch for the whole expression. Keep an `as unknown as T` inside one function at the unsound boundary it crosses.
- `items.find(...)!` crashes when nothing matches: handle the miss. A justified `!`: `document.getElementById('root')! // mounted in index.html`.
- `@ts-expect-error` errors once its cause is fixed ("Unused '@ts-expect-error' directive"), forcing its removal; `@ts-ignore` stays and silently hides the next error on that line. `@ts-nocheck` turns off the whole file. The directive is satisfied by any error on its line, so it over-matches; the only legitimate use is a deliberate type error in a test. In source, a runtime invariant the types cannot express or a dependency's wrong types gets an `as` on the one expression, with a comment (link the upstream issue), which keeps every other error on the line visible. Not legitimate: an error you don't understand. Reproduce it in a scratch file and name it ([The weird parts](types.md#the-weird-parts)).
