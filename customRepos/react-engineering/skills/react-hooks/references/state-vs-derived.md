# State, derived values, and refs

## Derive during render

If it can be computed from props or state, it is **not state**.

```tsx
// Two sources of truth, an extra render, and one frame where they disagree.
const [items, setItems] = useState<Item[]>([]);
const [activeCount, setActiveCount] = useState(0);

useEffect(() => {
  setActiveCount(items.filter(i => i.active).length);
}, [items]);
```

```tsx
const [items, setItems] = useState<Item[]>([]);
const activeCount = items.filter(i => i.active).length;      // always correct, by construction
```

"But it recomputes on every render" — yes, and for a filter over a list this costs nothing you can
measure. With the compiler on, it is memoized for you anyway. Optimize when a profile says so, not
before; and the fix is still a derivation, just a memoized one.

The rule generalizes: **any state that can be computed from other state is a bug waiting to happen**,
because the update that keeps them in sync will eventually be forgotten.

## Pick the right container

| You need | Use |
|---|---|
| A value that, when it changes, should re-render | `useState` |
| A value that changes but must **not** re-render (a timer id, the previous value, a DOM node) | `useRef` |
| Several values that change together, by well-defined transitions | `useReducer` |
| A value computable from other values | **Nothing** — derive it during render |
| Data owned by the server | A caching library — see `~/gitClones/dotclaude/customRepos/react-engineering/skills/react-state-and-data/` |
| A subscription to an external store | `useSyncExternalStore` — see `custom-hooks.md` |

A `ref` is an escape hatch from rendering: writing to `ref.current` does **not** re-render, and reading
it during render is not safe. Use it for values React does not need to see — never as "state that
doesn't re-render because re-rendering is slow".

## Model state so invalid states cannot exist

Four booleans give you sixteen combinations, of which four are legal:

```tsx
const [isLoading, setIsLoading] = useState(false);
const [isError, setIsError] = useState(false);
const [isSuccess, setIsSuccess] = useState(false);
const [isEmpty, setIsEmpty] = useState(false);
// isLoading && isError is meaningless — and reachable
```

A union makes the illegal ones unrepresentable, and TypeScript then *narrows* on it:

```tsx
type State =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'success'; data: Order[] }
  | { status: 'error'; message: string };

const [state, setState] = useState<State>({ status: 'idle' });

if (state.status === 'success') {
  state.data;         // TypeScript knows `data` exists here — and only here
}
```

This is the single highest-leverage habit in a TypeScript React codebase. A discriminated union turns a
class of runtime bug into a compile error.

## `useReducer` when transitions have rules

When "what can happen next" depends on where you are, a reducer puts the rules in one place instead of
scattering them across handlers:

```tsx
function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'fetch':   return { status: 'loading' };
    case 'resolve': return { status: 'success', data: action.data };
    case 'reject':  return { status: 'error', message: action.message };
  }
}

const [state, dispatch] = useReducer(reducer, { status: 'idle' });
```

The reducer is a pure function, which means it is trivially testable without rendering anything.

## Updater functions when the next value depends on the last

```tsx
setCount(count + 1);
setCount(count + 1);      // both read the same `count`. The result is +1, not +2.

setCount(c => c + 1);
setCount(c => c + 1);     // +2
```

Inside an effect or an async callback, the closed-over value can be several renders stale. The updater
form always receives the current value — prefer it whenever the new state is a function of the old.

## Lazy initial state

```tsx
const [state, setState] = useState(expensiveInit());     // runs on EVERY render; the result is
                                                          // discarded after the first
const [state, setState] = useState(() => expensiveInit()); // runs once
```

The argument to `useState` is evaluated every render even though it is used only once. Pass a function
when computing it costs anything — parsing `localStorage`, building a large structure.

The same trap in reverse: `useState(props.value)` captures the **initial** prop and then ignores it
forever. That is by design; if you want it to track the prop, either derive it or reset with a `key`.

## Never mutate state

```tsx
items.push(newItem);        // React compares by identity: same array, no re-render.
setItems(items);
```

```tsx
setItems([...items, newItem]);
setUser({ ...user, name });
```

React (and the compiler) compare by reference. Mutating in place produces a component that does not
update and no error to explain why. Use spreads, or Immer for deep updates.
