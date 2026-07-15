---
name: ts-annotations-and-assertions
description: Use TypeScript's assertion and annotation tools correctly — satisfies to check a value while keeping its narrow type, annotations for contracts, as and the non-null ! only as commented escape hatches, @ts-expect-error over @ts-ignore, and never @ts-nocheck or as any. Also covers the confusing corners: excess property checks, fresh vs stale objects, as const, the empty object type, and the type-vs-value worlds. Use when choosing between satisfies, as, and an annotation, silencing a type error, casting a value, using as const, or explaining a surprising excess-property or assignability error.
---

# Annotations and Assertions

Produces code where the type checker stays **on**: `satisfies` and annotations do the work, `as` and
`!` appear only where you can explain why the compiler is wrong, and every suppression is the kind
that fails loudly when the underlying bug is fixed.

The rules are in `../../CLAUDE.md`. The authority behind them is in `../ts-reference/`. This skill is
how to apply them.

## The one decision, in order

When you have a value and a type in mind, try these **in this order** and stop at the first that works:

1. **Annotate** the target (`const x: T = …`) — checks the value *and* fixes its type to `T`. Best
   when you want the value to *be* `T` and don't need a narrower type.
2. **`satisfies T`** (`const x = … satisfies T`) — checks the value against `T` but keeps the
   **narrow inferred** type. Best when you want the check *and* the literal detail (autocomplete on
   exact keys, literal values). This is the default modern tool.
3. **`as T`** — overrides the checker, keeps nothing, verifies nothing. Only when you genuinely know
   more than TypeScript, with a comment saying what and why.

`references/satisfies-vs-as.md` works through each with examples.

## Start here

1. **Default to `satisfies` for typed literals** — config objects, route tables, records that must
   match a type but whose exact keys/values you still want. `references/satisfies-vs-as.md`.
2. **Treat `as` and `!` as debt.** Each is a place the compiler's guarantee stops. Comment every one.
   `as any` and `as unknown as T` are almost always a modeling bug, not a cast.
3. **Suppress with `@ts-expect-error` + a reason**, never bare `@ts-ignore`, never `@ts-nocheck`.
   `references/error-suppression.md`.
4. **When an error is confusing, name the quirk** — excess property check, fresh vs stale object, the
   type/value worlds — instead of reaching for `as` to make it go away.
   `references/the-weird-parts.md`.
5. **Check `anti-patterns.md`**, then run `checklist.md`.

## References

| File | Covers |
|---|---|
| `references/satisfies-vs-as.md` | annotate vs `satisfies` vs `as`, the non-null `!`, `as const`, double assertions |
| `references/error-suppression.md` | `@ts-expect-error` vs `@ts-ignore` vs `@ts-nocheck`, and the three legitimate reasons to suppress |
| `references/the-weird-parts.md` | excess property checks, fresh/stale objects, evolving `any`, empty object type, type-vs-value worlds, `this` |

## Verify

```ts
type Route = { path: string; method: 'GET' | 'POST' };

// satisfies: checked AND still narrow —
const routes = {
  home: { path: '/', method: 'GET' },
  send: { path: '/send', method: 'POST' },
} satisfies Record<string, Route>;
routes.home.method; // 'GET' (literal kept), and a typo in `method` is a compile error

// as: the compiler verifies nothing here — reserve for genuine "I know more" cases
const el = document.getElementById('root') as HTMLCanvasElement; // needs a comment: why canvas?
```

Grep the diff for `as `, `!`, `@ts-ignore`, `@ts-nocheck`, `any`. Each hit should be either absent or
accompanied by a comment that justifies it. That grep is the review.
