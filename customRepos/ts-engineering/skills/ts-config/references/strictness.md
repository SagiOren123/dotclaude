# Strictness

The full flag-by-flag table is in `../~/gitClones/dotclaude/customRepos/ts-engineering/skills/ts-reference/references/tsconfig.md`. This is the applied
version: what to turn on and why it earns its place.

## `strict: true` is the floor, not the ceiling

`strict` bundles eight flags (`noImplicitAny`, `strictNullChecks`, `strictFunctionTypes`,
`strictBindCallApply`, `strictPropertyInitialization`, `noImplicitThis`,
`useUnknownInCatchVariables`, `alwaysStrict`). Turning it on is non-negotiable — without
`strictNullChecks` in particular, `T` does not mean "a `T`," and the whole type system is advisory.

But `strict` deliberately **excludes** several flags that catch real bugs, because they were added
later or are stricter than some codebases want. In this package, two of them are also mandatory.

## The two that are also mandatory

**`noUncheckedIndexedAccess`** — makes `arr[i]` and `record[key]` typed as `T | undefined`. This is
the single highest-value flag `strict` omits: it removes the most common crash that a `strict`-passing
program still has — reading an index that isn't there.

```ts
const first = users[0];   // User | undefined, not User
first.name;               // error until you handle the empty case
```

**`noImplicitOverride`** — requires the `override` keyword when a subclass replaces a base method. Now
renaming the base method turns every stale override into a compile error, instead of a silent orphan
method that never runs.

## Worth turning on, project-dependent

| Flag | Adds | Cost |
|---|---|---|
| `exactOptionalPropertyTypes` | Distinguishes "property absent" from "property present and `undefined`" | Stricter; some libraries' types fight it. Adopt deliberately. |
| `noImplicitReturns` | Every path returns or none does | Low; catches a real class of bug |
| `noFallthroughCasesInSwitch` | A `case` without `break`/`return` errors | Low |
| `noUnusedLocals` / `noUnusedParameters` | Dead bindings error | Overlaps ESLint — pick one place to enforce it, usually the linter, so it doesn't block work-in-progress builds |

## Do not weaken strict to make errors go away

Turning off `strictNullChecks` or adding `"noImplicitAny": false` to "fix" a wave of errors trades a
visible problem for an invisible one. The errors are the flag finding bugs. Fix them, or suppress the
specific line with `@ts-expect-error` and a reason (see
`../~/gitClones/dotclaude/customRepos/ts-engineering/skills/ts-annotations-and-assertions/references/error-suppression.md`) — never lower the whole config.
