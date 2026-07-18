# Error Suppression

Total TypeScript ch 11. Sometimes you must silence the compiler. The directive you choose decides
whether that silence rots into a hidden bug or fails loudly the day it is no longer needed.

## The three directives

| Directive | Effect | Verdict |
|---|---|---|
| `// @ts-expect-error <reason>` | Suppresses the error on the next line **and errors if there is no error** | Use this |
| `// @ts-ignore <reason>` | Suppresses the error on the next line, silently | Avoid |
| `// @ts-nocheck` | Turns off checking for the **entire file** | Never in new code |

## Why `@ts-expect-error` and not `@ts-ignore`

`@ts-expect-error` is self-cleaning. It asserts "there is an error here." The day the underlying cause
is fixed — a dependency ships correct types, you refactor the call — the error disappears, and
`@ts-expect-error` *itself* becomes an error ("unused suppression"). So it forces you to remove it.

`@ts-ignore` asserts nothing. When the real bug is fixed, the `@ts-ignore` stays, silently suppressing
*the next error to appear on that line* — which may be a genuine one. It outlives its reason.

```ts
// @ts-expect-error — upstream types wrong until lib@>=3.2 (issue #481)
legacyApi.doThing(payload);
```

Always include the reason. A bare `@ts-expect-error` is a mystery to the next reader and to yourself.

## When suppression is legitimate (Pocock's three)

1. **You know more than TypeScript** — a runtime invariant the type system cannot express, which you
   have verified. Often better solved with a type predicate or an `as` on a narrowed value, but a
   commented suppression is honest when those don't fit.
2. **TypeScript is "being dumb"** — a known compiler limitation or an incorrectly-typed dependency.
   Suppress at the call, link the upstream issue, and delete it when the fix lands (which
   `@ts-expect-error` forces).
3. **You are testing a type error on purpose** — in tests, `@ts-expect-error` *is* the assertion that
   a misuse is rejected. See `../~/gitClones/dotclaude/customRepos/ts-engineering/skills/ts-testing/references/type-level.md`.

## When it is NOT legitimate

Suppressing an error because you don't understand it. The error is information; silence it and you
ship the bug it described. Reproduce it in a scratch file, read it, fix the type. `@ts-nocheck` on a
file you "don't have time to fix" is this failure at file scale — it hides every present and future
error in that module.
