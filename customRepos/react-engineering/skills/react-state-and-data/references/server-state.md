# Server state

## Server data is not your state

It is a **cache of somebody else's state**. That reframing is the whole point: a cache has staleness, a
refresh policy, an invalidation story, and a shared identity across components. `useState` has none of
those, so every one of them becomes something you hand-roll — badly.

What a bare `useEffect` + `useState` fetch does not do:

- **dedupe** — three components needing the user make three requests;
- **cache** — navigate away and back, and you refetch, showing a spinner over data you already had;
- **revalidate** — the data is stale the moment it lands, and stays stale until a remount;
- **retry** — a blip on a flaky connection is a permanent error state;
- **cancel** — see the race below;
- **share** — two components fetching the same thing hold two copies that can disagree.

## The race

```tsx
useEffect(() => {
  fetch(`/api/search?q=${query}`)
    .then(r => r.json())
    .then(setResults);            // whichever response lands LAST wins
}, [query]);
```

The user types `ab`, then `abc`. Two requests are in flight. If `ab`'s server response is slower — a
completely ordinary event — it resolves *after* `abc`'s, and `setResults` overwrites the correct results
with the stale ones. The UI now shows results for a query that is no longer in the box, and there is no
error, no warning, and nothing in the logs.

The minimum fix is an abort:

```tsx
useEffect(() => {
  const controller = new AbortController();
  fetch(url, { signal: controller.signal })
    .then(r => r.json())
    .then(setResults)
    .catch(e => { if (e.name !== 'AbortError') setError(e); });
  return () => controller.abort();
}, [url]);
```

Which is a lot of code to write correctly, in every component, forever. Hence:

## TanStack Query

```tsx
function Orders() {
  const { data, error, isPending } = useQuery({
    queryKey: ['orders'],
    queryFn: fetchOrders,
  });

  if (isPending) return <Skeleton />;
  if (error) return <ErrorState error={error} />;
  return <OrderList orders={data} />;
}
```

Cache, dedupe, retry, cancellation, background revalidation, and a shared cache across every component
that uses the same key. The race above cannot happen: the query is keyed, and a response for an old key
is discarded.

## The query key *is* the dependency array

```tsx
useQuery({
  queryKey: ['orders', { status, page }],     // changes => a different cache entry, refetched
  queryFn: () => fetchOrders({ status, page }),
});
```

Every value the `queryFn` reads goes in the key. Omit one and you serve one filter's data under
another's cache entry — the same class of bug as a missing dependency, with the same cause.

Keep keys structured and hierarchical (`['orders']`, `['orders', id]`) so you can invalidate a whole
subtree at once.

## Staleness is a policy, not a bug

```tsx
useQuery({
  queryKey: ['orders'],
  queryFn: fetchOrders,
  staleTime: 30_000,       // trust it for 30s: no refetch on mount/focus within that window
});
```

`staleTime: 0` (the default) means "always revalidate in the background on mount and on focus" — correct
for a dashboard, wasteful for a list that changes hourly. Set it deliberately per query. This one knob
removes most "why is it fetching again?" complaints.

## Mutations invalidate

```tsx
const queryClient = useQueryClient();

const { mutate, isPending } = useMutation({
  mutationFn: createOrder,
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: ['orders'] });   // the list is now wrong; refetch it
  },
});
```

A mutation that does not invalidate leaves the user staring at the thing they just changed, unchanged.
That is the single most common bug in this layer.

## Optimistic updates

Show the result immediately, roll back on failure:

```tsx
useMutation({
  mutationFn: toggleFavorite,
  onMutate: async (id) => {
    await queryClient.cancelQueries({ queryKey: ['orders'] });     // stop an in-flight refetch
    const previous = queryClient.getQueryData(['orders']);          // snapshot for the rollback
    queryClient.setQueryData(['orders'], (old) => toggle(old, id)); // apply optimistically
    return { previous };
  },
  onError: (_err, _id, context) => {
    queryClient.setQueryData(['orders'], context?.previous);        // roll back
  },
  onSettled: () => {
    queryClient.invalidateQueries({ queryKey: ['orders'] });        // reconcile with the truth
  },
});
```

The `cancelQueries` line is the one people miss: without it, a refetch that was already in flight lands
after your optimistic write and clobbers it.

For a purely local optimistic display tied to an Action, React's own `useOptimistic` is simpler — see
`~/gitClones/dotclaude/customRepos/react-engineering/skills/react-forms/`.

## Do not copy the cache into state

```tsx
const { data } = useQuery({ queryKey: ['orders'], queryFn: fetchOrders });
const [orders, setOrders] = useState(data);        // a second copy that never updates again
```

`data` *is* the state. Copying it into `useState` re-creates every problem the library just solved, and
freezes the copy at the first render. If you need to edit a server value in a form, that is a **draft** —
a separate, explicitly-named piece of client state, seeded on open and discarded on cancel.

## `use()` for a promise you already have

React 19's `use()` unwraps a promise during render, suspending until it resolves:

```tsx
function Comments({ promise }: { promise: Promise<Comment[]> }) {
  const comments = use(promise);          // suspends; the nearest <Suspense> shows its fallback
  return <List items={comments} />;
}
```

It is a way to *consume* a promise created elsewhere — not a data-fetching library. Creating the promise
during render (`use(fetch(url))`) starts a new request on every render. Use it with a cache, or with a
promise passed down as a prop; use a query library for everything else.
