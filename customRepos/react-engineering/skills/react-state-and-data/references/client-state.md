# Client state

What is left after server state moves to a query cache and shareable state moves to the URL: modals,
wizard steps, drafts, selections, toggles. It is a smaller pile than most codebases assume — which is why
the state-management debate matters less than the classification does.

## Lift to the closest common ancestor. No higher.

State starts inside the component that uses it. It moves up only when a sibling needs it, and only as far
as the first ancestor they share.

```
    Page                    ← not here
      └── Toolbar           ← lift to here: both children need `selected`
            ├── FilterBar
            └── ActionBar
```

Each level you lift costs a re-render of everything below it, and hides where the state actually belongs.
"Put it in the global store so any component can reach it" is how a codebase ends up with a store nobody
can reason about.

## Context is not a state manager

Context solves **prop drilling**, not state management. It is a transport, and it has a cost that
surprises people: **every consumer re-renders when the value's identity changes** — regardless of whether
it reads the part that changed.

```tsx
<AppContext value={{ user, theme, sidebarOpen, setSidebarOpen }}>
```

Toggle the sidebar, and every component reading `user` re-renders too. In a large tree, this is the
performance bug that gets blamed on React.

Two rules keep it healthy:

**Split contexts by change frequency.** A rarely-changing value (the current user, the theme) does not
belong in the same context as a value that changes on every keystroke.

```tsx
<UserContext value={user}>              {/* changes ~never */}
  <ThemeContext value={theme}>          {/* changes rarely */}
    <SidebarContext value={sidebar}>    {/* changes often — only its consumers re-render */}
```

**Give the value a stable identity.** `value={{ user }}` creates a new object every render, so every
consumer re-renders every time the provider does — even when `user` has not changed. With React Compiler
on, this is memoized for you. Without it, memoize the value yourself.

React 19 lets you render the context directly as the provider:

```tsx
<ThemeContext value={theme}>   {/* <ThemeContext.Provider> still works */}
```

And always guard the consumer:

```tsx
function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within <ThemeProvider>');
  return ctx;
}
```

Without the guard, using it outside the provider gives you `undefined` and a crash three lines later
that says nothing about the real problem.

## When a store earns its place

Reach for Zustand / Jotai / Redux when **all** of these are true:

- the state is genuinely global (many unrelated components, at different depths);
- it changes often enough that context's re-render-everything behaviour hurts;
- it is not server state (that is the query cache's job — do not put API data in Redux);
- it is not URL state.

That is a much narrower set than most apps assume. A store's real advantage over context is **selector
subscriptions**: a component re-renders only when the slice it selected changes.

```tsx
const useStore = create<Store>((set) => ({
  sidebarOpen: false,
  toggleSidebar: () => set(s => ({ sidebarOpen: !s.sidebarOpen })),
}));

const sidebarOpen = useStore(s => s.sidebarOpen);   // re-renders only when THIS changes
```

Keep actions in the store next to the state they change, so the transition rules live in one place rather
than being reassembled at each call site.

## `useSyncExternalStore` for anything React does not own

A subscription read with `useState` + `useEffect` can *tear*: between the render and the effect, the
external value changes, and the UI briefly shows a value that was never true.

```tsx
const isOnline = useSyncExternalStore(subscribe, () => navigator.onLine, () => true);
```

Use it for browser APIs, a media query, a non-React store. `getSnapshot` must return a cached value —
returning a fresh object each call is an infinite loop, because React sees a new identity every time.

## Drafts are client state, explicitly

Editing server data in a form is the one legitimate reason to copy it:

```tsx
const { data: order } = useQuery({ queryKey: ['order', id], queryFn: () => fetchOrder(id) });
const [draft, setDraft] = useState<Order | null>(null);   // seeded when the user opens the editor
```

Name it a draft. It is a deliberate, temporary fork of the server's value, discarded on cancel and
reconciled on save. That is a different thing from accidentally copying the cache into state — the
difference is that you meant it, and you know when it ends.
