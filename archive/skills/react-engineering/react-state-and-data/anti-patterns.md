# Anti-patterns: state and data

## Fetching into `useState`

```tsx
const [orders, setOrders] = useState<Order[]>([]);
const [isLoading, setIsLoading] = useState(true);
const [error, setError] = useState<Error | null>(null);

useEffect(() => {
  setIsLoading(true);
  fetch('/api/orders')
    .then(r => r.json())
    .then(setOrders)
    .catch(setError)
    .finally(() => setIsLoading(false));
}, []);
```

Thirteen lines that reimplement a query library, minus the cache, the dedupe, the retry, the background
revalidation, the cancellation, and the shared identity across components. Navigate away and back and it
refetches from scratch, showing a spinner over data it had a second ago. Three components needing orders
make three requests.

```tsx
const { data, error, isPending } = useQuery({ queryKey: ['orders'], queryFn: fetchOrders });
```

## The response race

```tsx
useEffect(() => {
  fetch(`/api/search?q=${query}`).then(r => r.json()).then(setResults);
}, [query]);
```

Type `ab`, then `abc`. Both are in flight. If `ab` is slower it lands *last* and overwrites `abc`'s
results — the UI shows results for a query that is no longer in the box. No error, no warning.

Abort on cleanup, or use a query library, which keys the request and discards stale responses.

## Copying the query cache into state

```tsx
const { data } = useQuery({ queryKey: ['orders'], queryFn: fetchOrders });
const [orders, setOrders] = useState(data);       // captured once; never updates again
```

`useState`'s argument is the *initial* value. When the query revalidates, `orders` does not change. You
now have a stale copy of a cache that was working perfectly.

`data` is the state. If you need an editable copy, call it a `draft` and manage it deliberately.

## Filters in component state

```tsx
const [status, setStatus] = useState('all');
const [page, setPage] = useState(1);
```

Not shareable, not bookmarkable, lost on reload, and the Back button leaves the page instead of undoing
the filter. This is `?status=…&page=…`.

## Mirroring the URL into state

```tsx
const [params] = useSearchParams();
const [status, setStatus] = useState(params.get('status'));
```

Two sources of truth for one value; they diverge on Back, on a pasted link, on a reload. Read the URL
during render.

## A mutation that does not invalidate

```tsx
useMutation({ mutationFn: createOrder });      // and nothing else
```

The order is created; the list still shows the old data; the user assumes it failed and clicks again. Add
`onSuccess: () => queryClient.invalidateQueries({ queryKey: ['orders'] })`.

## An incomplete query key

```tsx
useQuery({
  queryKey: ['orders'],                        // does not mention `status`
  queryFn: () => fetchOrders({ status }),      // but the fetch depends on it
});
```

Every filter writes to the same cache entry, so switching filters serves the previous filter's data — and
may not even refetch. The key must contain everything the function reads. It is the dependency array, and
it has the same failure mode.

## Server data in Redux

```tsx
dispatch(fetchOrders());        // a thunk, a reducer, a loading flag, an error flag, by hand
```

You have hand-rolled a cache with no expiry, no dedupe, no revalidation, and a great deal of boilerplate.
Server data belongs in a query cache. Redux (or Zustand) is for genuinely global *client* state.

## One giant context

```tsx
<AppContext value={{ user, theme, cart, sidebarOpen, notifications, setX, setY }}>
```

Every consumer re-renders when any of it changes — so opening the sidebar re-renders the component that
only wanted the user's name. Split by change frequency, and let the rarely-changing values sit still.

## An unstable context value

```tsx
<ThemeContext value={{ theme, setTheme }}>     // a new object identity every render
```

Every consumer re-renders every time the provider re-renders, even when `theme` is unchanged. The
compiler handles this for you; without it, memoize the value.

## Global by default

```tsx
const useStore = create(() => ({ isModalOpen: false }));   // used by exactly one component
```

State that one component owns belongs in that component. A store is for state whose owner is genuinely
"the app" — and reaching for it early is how a codebase ends up unable to say who changes what.

## Derived state, stored

```tsx
const [total, setTotal] = useState(0);
useEffect(() => { setTotal(items.reduce((s, i) => s + i.price, 0)); }, [items]);
```

An extra render, a stale frame, and a second source of truth. `const total = items.reduce(...)`.
