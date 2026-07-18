---
name: react-components
description: Write React components to a consistent standard — pure render, composition with children and slots over boolean prop explosions, ref as an ordinary prop (forwardRef is legacy), stable keys from the data, typed props with discriminated unions, controlled vs uncontrolled inputs, error boundaries, and semantic accessible markup. Use when asked to write, split, or refactor a component, design a component API or a prop interface, build a reusable or compound component, fix a key warning or a list bug, or make a component accessible.
---

# React Components

Produces components with an API you can read from the call site: pure render, composition instead of a
prop for every variation, and markup a screen reader can navigate.

The rules are in `~/gitClones/dotclaude/customRepos/react-engineering/CLAUDE.md`. This skill is how to apply them.

## Start here

1. **Render is pure.** Same props and state, same output. No fetching, no mutation, no `document`, no
   random values, no writing a ref. Side effects live in handlers and effects.
   `references/component-design.md`.
2. **Compose, do not configure.** When a component grows its fifth boolean prop, the answer is
   `children` and slots — not a sixth. `references/composition.md`.
3. **Key by a stable id from the data.** Not the array index. The index is correct exactly until the
   list reorders, filters, or deletes — and then it silently moves state onto the wrong row.
   `references/component-design.md`.
4. **Make illegal props unrepresentable.** A discriminated union on the props beats optional fields the
   caller can combine into nonsense. `references/component-design.md`.
5. **Check `anti-patterns.md`**, then run `checklist.md`.

## React 19: `ref` is just a prop

`forwardRef` is legacy. A function component receives `ref` like anything else:

```tsx
// Before
const Input = forwardRef<HTMLInputElement, Props>((props, ref) => <input ref={ref} {...props} />);

// React 19
function Input({ ref, ...props }: Props & { ref?: React.Ref<HTMLInputElement> }) {
  return <input ref={ref} {...props} />;
}
```

Do not write new `forwardRef`. Unwrap the ones you touch.

## References

| File | Covers |
|---|---|
| `references/component-design.md` | Purity, props typing, keys, controlled vs uncontrolled, refs, error boundaries |
| `references/composition.md` | `children`, slots, compound components, render props, when to split a component |
| `references/accessibility.md` | Semantic elements, labels, focus, keyboard, ARIA as a last resort |

## The three most often broken

**The array index as a key.** `key={index}` tells React "the item at position 2 is the same item it was
last render". Delete the first row and every key shifts up — so React reuses the DOM node and the *state*
of row 2 for what is now row 1. Your checkbox ticks appear on the wrong records. Use `key={item.id}`.
`references/component-design.md`.

**The boolean prop explosion.** `<Button primary secondary large disabled loading icon iconOnly />` —
six booleans, sixty-four combinations, most of them meaningless, and a component whose render is a
thicket of conditionals. A `variant` union for the exclusive choices, and `children` for the content.
`references/composition.md`.

**A `div` with an `onClick`.** It is not focusable, it does not respond to Enter or Space, it announces
nothing to a screen reader, and it is not in the tab order. `<button>` is one element and gives you all
four. `references/accessibility.md`.

## Verify

```bash
pnpm lint && pnpm tsc --noEmit

grep -rn "key={index}\|key={i}\|key={idx}" src --include=*.tsx    # must be empty
grep -rn "forwardRef" src --include=*.tsx                          # legacy: ref is a prop now
grep -rn "onClick" src --include=*.tsx | grep -E "<(div|span)"     # each is a missing <button>
grep -rn "dangerouslySetInnerHTML" src --include=*.tsx             # each must be sanitized
```

A component is done when: its render is pure, its props cannot express an invalid combination, its lists
are keyed by data, every interactive element is a real element, and the call site reads like a
description of the UI.
