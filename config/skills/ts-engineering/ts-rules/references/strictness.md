# Strictness

What `strict` turns on, what it leaves off, and which of the extras earn their place. Source of truth
for each flag: the TSConfig Reference (<https://www.typescriptlang.org/tsconfig>); confirm a flag's
effect and default there, not from memory.

## `strict: true` is the floor, not the ceiling

`strict` is a bundle (and the default since 6.0 — write it anyway). It turns on:

| Flag | Catches |
|---|---|
| `noImplicitAny` | A parameter or variable the compiler cannot infer silently becoming `any` |
| `strictNullChecks` | `null`/`undefined` used where a value is required — the flag that makes `T` mean "a `T`", not "maybe one" |
| `strictFunctionTypes` | Unsound contravariant function-parameter assignments |
| `strictBindCallApply` | Wrongly-typed arguments to `.bind`/`.call`/`.apply` |
| `strictPropertyInitialization` | A non-optional class field never assigned in the constructor |
| `strictBuiltinIteratorReturn` | Built-in iterators' `return` value typed `any` instead of `undefined` (5.6+) |
| `noImplicitThis` | `this` with an implicit `any` type |
| `useUnknownInCatchVariables` | `catch (e)` where `e` is `any` — with this on it is `unknown` |
| `alwaysStrict` | Sloppy-mode JavaScript; since 6.0 all code is strict mode, and 7.0 rejects `false` |

Without `strictNullChecks` in particular the whole type system is advisory.

## What `strict` leaves off

`strict` deliberately excludes flags that catch real bugs, because they were added later or are
stricter than some codebases want.

**Mandatory here:**

- **`noUncheckedIndexedAccess`** — `arr[i]` and `record[key]` become `T | undefined`. The single
  highest-value flag `strict` omits: it removes the most common crash a `strict`-passing program still
  has — reading an index that isn't there.

  ```ts
  const first = users[0];   // User | undefined, not User
  first.name;               // error until you handle the empty case
  ```

- **`noImplicitOverride`** — requires `override` when a subclass replaces a base method, so renaming the
  base method turns every stale override into a compile error instead of a silent orphan.

**Worth turning on, project-dependent:**

| Flag | Adds | Cost |
|---|---|---|
| `exactOptionalPropertyTypes` | Distinguishes "property absent" (`a?: string`) from "present and `undefined`" (`a: string \| undefined`) | Stricter; some libraries' types fight it. Adopt deliberately. |
| `noImplicitReturns` | Every path returns or none does | Low; catches a real class of bug |
| `noFallthroughCasesInSwitch` | A non-empty `case` without `break`/`return` errors | Low |
| `noUnusedLocals` / `noUnusedParameters` | Dead bindings error | Overlaps the linter — enforce it in one place, usually the linter, so it doesn't block work-in-progress builds |

## Never weaken it to clear errors

Turning off `strictNullChecks` or setting `"noImplicitAny": false` to "fix" a wave of errors trades a
visible problem for an invisible one. Fix the code, or suppress the specific line with
`@ts-expect-error` and a reason ([error-suppression.md](error-suppression.md)).
