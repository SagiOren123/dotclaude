# Checklist: hooks

Run before calling the code done.

## Effects

- [ ] Every effect names an external system it synchronizes with (a socket, a listener, a timer, a browser API, a non-React widget)
- [ ] No effect exists only to compute a value from props or state
- [ ] No effect exists only to react to a user event — that logic is in the handler
- [ ] No effect fetches data (a caching library does)
- [ ] No effect syncs a prop into state — a `key` resets the component instead
- [ ] Every subscription, listener, timer, and observer returns a cleanup
- [ ] The app survives StrictMode's double mount without a `didMount` ref
- [ ] Non-reactive logic inside a reactive effect is in `useEffectEvent`, not omitted from the deps
- [ ] `useLayoutEffect` is used only where a measurement must happen before paint

## Dependencies

- [ ] `eslint-plugin-react-hooks` passes with no disables
- [ ] No dependency was removed to stop a loop (the cause was fixed instead)
- [ ] Objects and functions used only inside an effect are declared inside it
- [ ] No effect sets the state it depends on

## State

- [ ] Nothing is in state that could be derived during render
- [ ] Invalid states are unrepresentable (a discriminated union, not a pile of booleans)
- [ ] `useReducer` where transitions have rules; `useState` where they do not
- [ ] Every update whose next value depends on the previous uses the updater form (`setX(x => …)`)
- [ ] Expensive initial state is passed as a function (`useState(() => …)`)
- [ ] No state is mutated in place — new objects and arrays
- [ ] `useRef` holds only values that are never rendered

## Custom hooks

- [ ] Every custom hook starts with `use` and owns one concern
- [ ] No hook is called conditionally (guard *inside* the hook instead)
- [ ] External stores are read with `useSyncExternalStore`, and `getSnapshot` returns a cached value
