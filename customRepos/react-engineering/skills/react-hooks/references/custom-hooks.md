# Custom hooks

## What a custom hook is

A function whose name starts with `use` and that calls other hooks. That is all. It is **not** a way to
share state — every component that calls a hook gets its own, independent state. It is a way to share
*logic*.

```tsx
function useOnlineStatus(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => navigator.onLine,        // client snapshot
    () => true                     // server snapshot, if the app ever SSRs
  );
}

function subscribe(callback: () => void) {
  window.addEventListener('online', callback);
  window.addEventListener('offline', callback);
  return () => {
    window.removeEventListener('online', callback);
    window.removeEventListener('offline', callback);
  };
}
```

Two components calling `useOnlineStatus()` share the browser's state, but not React state — because the
*store* is external. That is the distinction to keep straight.

## The rules of hooks, and why

1. **Call hooks at the top level.** Never in a condition, a loop, or a nested function.
2. **Call hooks only from components or other hooks.**

React identifies hooks **by call order**, not by name. A hook behind an `if` shifts every subsequent
hook's index the moment the condition flips, and React hands your `useState` the value belonging to a
different one:

```tsx
if (isLoggedIn) {
  const [name, setName] = useState('');    // hook #1 — sometimes
}
const [theme, setTheme] = useState('dark'); // hook #1 or #2, depending on a runtime value
```

Put the condition *inside* the hook call, or split the component in two.

`eslint-plugin-react-hooks` enforces both rules. Do not disable it — a violation is a real bug every
single time.

## One concern per hook

A hook that fetches a user, tracks a page view, syncs the title, and manages a modal is four hooks
wearing a trenchcoat. Split by *what it synchronizes with*, so each one can be understood and reused
on its own.

Good custom hooks extract a **non-obvious, repeated** piece of logic:

```tsx
function useDebouncedValue<T>(value: T, delay = 300): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(id);       // the cleanup IS the debounce
  }, [value, delay]);

  return debounced;
}
```

A hook that wraps a single `useState` and returns it unchanged is not extraction; it is indirection.

## Return an object when there are more than two values

```tsx
const [value, setValue] = useToggle();                 // a pair reads fine as a tuple
const { data, error, isLoading, refetch } = useOrders(); // four positional values would be unreadable
```

Tuples let the caller name things (`const [isOpen, setIsOpen]`), which is why `useState` is one. Beyond
two, names beat positions.

## A hook may not be called conditionally — but it may *return* conditionally

Guarding *inside* is fine and often what you want:

```tsx
function useOrder(id: string | null) {
  const query = useQuery({
    queryKey: ['order', id],
    queryFn: () => fetchOrder(id!),
    enabled: id !== null,          // the hook is always called; the fetch is conditional
  });
  return query;
}
```

The hook runs unconditionally; the *work* is conditional. That is the shape to reach for whenever you
are tempted to write `if (x) useSomething()`.

## `useSyncExternalStore` for anything outside React

Subscribing to an external store with `useState` + `useEffect` has a tearing bug: between render and the
effect firing, the store can change, and the UI shows a value that was never true.

```tsx
const width = useSyncExternalStore(
  (cb) => { window.addEventListener('resize', cb); return () => window.removeEventListener('resize', cb); },
  () => window.innerWidth,
  () => 0
);
```

Use it for browser APIs, a Redux-like store, or any subscription that has a current value. It is what
state libraries use internally.

`getSnapshot` must return a **cached** value — returning a fresh object each call (`() => ({ width })`)
is an infinite render loop, because React sees a new identity every time.
