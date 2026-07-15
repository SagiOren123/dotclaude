---
name: ts-types
description: Write TypeScript types to a consistent standard — prefer inference and annotate only at boundaries, use unknown instead of any at untyped edges, model data as discriminated unions so illegal states are unrepresentable, narrow before use, and choose interface vs type deliberately. Use when asked to type a value, function, or object, add or fix a type annotation, remove an any, turn a set of booleans into a union, narrow an unknown, pick between interface and type, or apply a utility type like Partial/Pick/Omit/Record.
---

# TypeScript Types

Produces types you can trust at a glance: no `any` leaking checks off, no state whose fields can
contradict each other, no annotation that just repeats what inference already knew.

The rules are in `../../CLAUDE.md`. The authority behind them is in `../ts-reference/`. This skill is
how to apply them.

## Start here

1. **Let inference work; annotate the contract.** Annotate function parameters, exported/public
   return types, and exported values — the things other code binds to. Let locals and obvious return
   types infer. An annotation that repeats the inferred type is noise. `references/annotations-and-inference.md`.
2. **At an untyped edge, reach for `unknown`, not `any`.** JSON, `catch`, a third-party `any` — take
   it as `unknown` and **narrow** before use. `any` turns off checking for everything downstream.
   `references/annotations-and-inference.md`.
3. **Model so illegal states cannot be written.** Before adding a second boolean, ask whether a
   discriminated union says it better. `references/unions-and-narrowing.md`.
4. **Narrow, do not assert.** Reach for `typeof`/`in`/`instanceof`/a discriminant and let control
   flow narrow the type. An `as` here is skipping the check you actually want.
   `references/unions-and-narrowing.md`.
5. **Choose `interface` vs `type` by the shape, not by habit**, and derive object variations with
   utility types instead of hand-copying. `references/objects-and-interfaces.md`, `references/utility-types.md`.
6. **Check `anti-patterns.md`**, then run `checklist.md`.

## The decisions this skill exists to get right

| Question | Answer | Where |
|---|---|---|
| Annotate this, or let it infer? | Annotate boundaries (params, public returns, exports); infer the rest | `references/annotations-and-inference.md` |
| `any` or `unknown` at this edge? | `unknown`, then narrow. `any` only with a comment saying why | `references/annotations-and-inference.md` |
| Two booleans, or a union? | A discriminated union if the combinations are not all valid | `references/unions-and-narrowing.md` |
| `interface` or `type`? | `interface` for extensible object shapes; `type` for unions/tuples/mapped | `references/objects-and-interfaces.md` |
| New type, or derive one? | Derive with `Pick`/`Omit`/`Partial`/`Record` when it is a variation of an existing one | `references/utility-types.md` |

## References

| File | Covers |
|---|---|
| `references/annotations-and-inference.md` | Annotate vs infer, contextual typing, `any` vs `unknown`, `void`, literal widening |
| `references/unions-and-narrowing.md` | Unions, literals, wide vs narrow, every narrowing form, discriminated unions, `never` exhaustiveness |
| `references/objects-and-interfaces.md` | `interface` vs `type`, intersections, `extends`, index signatures, `Record`, `readonly` |
| `references/utility-types.md` | Deriving object variations without duplication, and the sharp edges of `Omit`/`Readonly`/`Partial` |

## Verify

Type-check with the project's strict config. The type is right when:

```ts
// The union makes the impossible impossible:
type State =
  | { status: 'loading' }
  | { status: 'error'; error: Error }
  | { status: 'success'; data: Data };
// there is no way to be 'success' without `data`, or hold an `error` while 'loading'.

// Narrowing, not asserting:
function area(s: Shape) {
  switch (s.kind) {
    case 'circle': return Math.PI * s.r ** 2;
    case 'square': return s.side ** 2;
    default: {
      const _exhaustive: never = s; // a new kind added to Shape breaks this line
      return _exhaustive;
    }
  }
}
```

Run `tsc --noEmit`. A missing case, a wrong narrow, or an `any` leak shows up here — that is the test.
