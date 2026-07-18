---
name: react-hooks
description: Write React hooks to a consistent standard — effects only for synchronizing with systems outside React, derived values computed during render instead of stored in state, complete dependency arrays with cleanup, useEffectEvent for non-reactive logic inside an effect, and custom hooks that own one concern. Use when asked to write or fix a useEffect, add state, extract a custom hook, remove an infinite render loop or a stale closure, handle a subscription or a browser API, or decide between state, a ref, and a derived value.
---

# React Hooks

Produces components that re-render for reasons you can name: no effect that should have been a render,
no state that should have been a derivation, and no dependency array that lies about what it reads.

The rules are in `~/gitClones/dotclaude/customRepos/react-engineering/CLAUDE.md`. This skill is how to apply them.

## Start here

1. **Ask what the effect synchronizes with.** An effect connects React to something *outside* it — a
   socket, an event listener, a timer, a non-React widget. If you cannot name the outside system, you
   do not want an effect. `references/effects.md`.
2. **Derive during render.** Anything computable from props or state is computed, not stored. State
   that mirrors state is two sources of truth, and they will disagree.
   `references/state-vs-derived.md`.
3. **Handle events in handlers.** Code that should run *because the user did something* goes in the
   handler. An effect that watches state to detect that the user did something runs a render late and
   fires again on every unrelated change. `references/effects.md`.
4. **Declare every dependency, and clean up.** The lint rule is right, essentially always. When an
   effect reads something it must *not* react to, that logic goes in `useEffectEvent` — not out of the
   array. `references/effects.md`.
5. **Check `anti-patterns.md`**, then run `checklist.md`.

## You probably do not need an effect

The single highest-value question in a React review. An effect is right for the middle column only.

| Instead of an effect | Do this |
|---|---|
| Computing a filtered/sorted/derived value into state | Compute it during render |
| Resetting state when a prop changes | Give the component a `key` |
| Fetching data | A caching library — see `~/gitClones/dotclaude/customRepos/react-engineering/skills/react-state-and-data/` |
| Running code because the user clicked | Put it in the `onClick` handler |
| Notifying a parent when state changes | Call the parent's callback in the same handler that set the state |
| Subscribing to a store, an event, a socket | **An effect** (with cleanup) |
| Reading or writing the DOM after paint | **An effect** (or a ref callback) |

## References

| File | Covers |
|---|---|
| `references/effects.md` | What an effect is for, dependencies, cleanup, `useEffectEvent`, the double-invoke in StrictMode |
| `references/state-vs-derived.md` | Derived values, `useState` vs `useRef` vs `useReducer`, state modeling, lazy init |
| `references/custom-hooks.md` | Extracting a hook, naming, what a hook may and may not do, `useSyncExternalStore` |

## The three most often broken

**The effect that should have been a derivation.**

```tsx
const [visible, setVisible] = useState<Item[]>([]);
useEffect(() => { setVisible(items.filter(i => i.active)); }, [items]);   // renders twice, always
```

React renders, runs the effect, sets state, and renders *again* — every time. And `visible` is stale
for one frame in between. It is `const visible = items.filter(i => i.active);` during render.
`references/state-vs-derived.md`.

**The lying dependency array.** Removing a dependency to stop a loop does not fix the loop; it hides
it, and buys a stale closure that reads last render's props forever. Fix the *cause*: an object or
function recreated every render, or state written by the same effect that reads it. When the effect
genuinely must read a value without re-running, that read belongs in `useEffectEvent`.
`references/effects.md`.

**The missing cleanup.** An effect that subscribes without returning an unsubscribe leaks the
subscription on every re-run and every unmount — and in development StrictMode mounts twice, so you
get two listeners immediately. A cleanup is not an edge case; it is half of the API.
`references/effects.md`.

## Verify

```bash
pnpm lint          # eslint-plugin-react-hooks v6, flat config, compiler rules on — it must be clean
pnpm tsc --noEmit

# Every effect that calls setState on data it derives from props is a bug:
grep -rn -B2 -A4 "useEffect" src --include=*.tsx | grep -n "setState\|set[A-Z]"   # inspect each

# Effects that subscribe must return a cleanup:
grep -rn -A6 "addEventListener\|subscribe(\|setInterval" src --include=*.tsx      # each needs a return
```

The hooks are right when: every effect names an external system it synchronizes with, no effect exists
only to compute a value, every dependency array is what the lint rule says it is, and every subscription
has a cleanup.
