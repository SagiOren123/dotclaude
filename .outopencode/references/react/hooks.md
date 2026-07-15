# Hooks

Part of the React deep dive. Siblings: `components.md`, `state-and-data.md`, `forms.md`, `performance.md`.

**The single highest-value question: what does this effect synchronize with outside React?** A socket,
a listener, a timer, a non-React widget — name it, or you don't want an effect.

Reach for something else first: filtering/sorting/deriving a value → compute it during render;
resetting state when a prop changes → `key={propValue}` on the component; fetching data → a caching
library (`state-and-data.md`); reacting to a click → the `onClick` handler; notifying a parent when state changes → call
the parent callback in the *same* handler that set the state. An effect is correct for subscribing to a
store/event/socket (with cleanup) and for reading/writing the DOM after paint.

**Derive during render — don't mirror it into state.** State that mirrors state is two sources of truth
that will disagree:

```tsx
// Bad — extra render, one frame of stale `visible`
const [visible, setVisible] = useState<Item[]>([]);
useEffect(() => { setVisible(items.filter(i => i.active)); }, [items]);

// Good
const visible = items.filter(i => i.active);
```

**Dependency arrays don't lie — fix the cause, not the array.** Removing a dependency to stop a loop
hides the loop and buys a stale closure reading last render's props forever. Real causes: an
object/function recreated every render (hoist it, or use a primitive dep), or state written by the same
effect that reads it. When an effect must read a value without reacting to it, keep that read out of the
deps — via a ref on **18.x**, or `useEffectEvent` where the React version has it (experimental / 19
canary — not stable in 18.x):

```tsx
// 18.x: a ref holds the latest value without making the effect react to it
const countRef = useRef(count);
countRef.current = count;
useEffect(() => {
  const id = setInterval(() => log(countRef.current, roomId), 1000);
  return () => clearInterval(id);
}, [roomId]);

// Where useEffectEvent is available: the non-reactive read lives in the event, not out of the array
const onTick = useEffectEvent(() => log(count, roomId)); // count/roomId not reactive here
useEffect(() => {
  const id = setInterval(onTick, 1000);
  return () => clearInterval(id);
}, []); // onTick excluded — useEffectEvent values are stable
```

**Cleanup is half the API, not an edge case.** A subscription without an unsubscribe leaks on every
re-run and unmount — and StrictMode double-mounts in dev, so you see two listeners immediately.

**State vs ref vs derived:** `useState` for a value that changes and should re-render; `useRef` for a
value that changes but must *not* re-render (timers, previous values, DOM nodes, accumulators read only
in handlers); derived (`const x = ...`, store nothing) for anything computable from props/state;
`useReducer` when several state fields change together via well-named transitions.

**Lazy init for expensive initial state:** `useState(() => parseTree(largeInput))` — the function form
runs once, not `useState(parseTree(largeInput))` which runs every render before being discarded.

**Custom hooks** own one concern, are named `use*` (lint depends on it), and may call other hooks but
must not conditionally skip them. Extract one only when the same hook sequence repeats in 2+ places —
not preemptively. `useSyncExternalStore` is the correct primitive for subscribing to any store outside
React (required for safe concurrent rendering — a manual subscription + `useState` can tear).

Verify: `pnpm lint` must be clean under `eslint-plugin-react-hooks` (flat config, v6, compiler rules on).
Every `useEffect` that calls `setState` on data derived from its own deps is a bug; every
`addEventListener`/`subscribe(`/`setInterval` needs a returned cleanup.
