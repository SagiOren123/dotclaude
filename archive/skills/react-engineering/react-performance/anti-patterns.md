# Anti-patterns: performance

## Memoizing everything, on faith

```tsx
const handleClick = useCallback(() => setOpen(true), []);
const label = useMemo(() => `${count} items`, [count]);
const style = useMemo(() => ({ padding: 8 }), []);
export default memo(Row);
```

No profile said any of this was needed. Each one adds a dependency array — and a wrong array is a **stale
closure**, a correctness bug traded for an imagined win. `useMemo` on a string template costs more than
it saves.

With the React Compiler on, all of it is redundant: it memoizes the same values, more precisely, with no
arrays for you to get wrong.

## `memo()` with unstable props

```tsx
const Row = memo(OrderRow);

<Row order={order} style={{ padding: 8 }} onSelect={() => select(order.id)} />
```

`memo` compares props shallowly. `style` and `onSelect` are new every render, so the comparison always
fails and the component re-renders anyway — you have added a comparison and gained nothing. `memo` around
a component whose props are unstable is pure cost.

## Optimizing without measuring

```tsx
// "This looked slow."
export default memo(Header, (prev, next) => prev.title === next.title);
```

A custom comparator on a component that renders in 0.2ms. Meanwhile the actual problem is a 2MB bundle,
or an unvirtualized list, or a request waterfall — none of which memoization touches. Profile, then act.

## Deleting the memos before turning the compiler on

Removing `useMemo` and `useCallback` in a codebase where the compiler is *not* yet enabled removes the
only memoization there is. Enable it, verify it, *then* clean up.

## Rendering the whole list

```tsx
{orders.map(order => <OrderRow key={order.id} order={order} />)}     // orders.length === 12000
```

Twelve thousand components, twelve thousand DOM nodes. No memoization strategy survives this. Virtualize.

## State at the top of the page

```tsx
function Page() {
  const [query, setQuery] = useState('');       // every keystroke re-renders everything below
  return (
    <>
      <SearchInput value={query} onChange={setQuery} />
      <ExpensiveChart />                        {/* re-renders on every keystroke, for no reason */}
    </>
  );
}
```

The fix is not `memo(ExpensiveChart)`. It is moving the state into the component that owns it, so `Page`
does not re-render at all.

## One context holding everything

```tsx
<AppContext value={{ user, theme, cart, sidebarOpen, notifications }}>
```

Every consumer re-renders when any field changes. Opening the sidebar re-renders the component that just
wanted the user's name. Split by change frequency.

## An unstable context value

```tsx
<ThemeContext value={{ theme, setTheme }}>       // new object identity every render
```

Every consumer re-renders whenever the provider does, even when `theme` has not changed.

## A transition used to fix a slow render

```tsx
startTransition(() => setRows(tenThousandRows));
```

The render is still slow — the transition only makes it interruptible, so the input stays responsive
while the jank happens. It is a responsiveness tool, not a speed tool. If the render is slow because of
volume, virtualize.

## Importing a library for one function

```tsx
import _ from 'lodash';                    // the whole library into the bundle
const unique = _.uniq(items);
```

```tsx
const unique = [...new Set(items)];        // no dependency at all
```

Check the bundle report. The initial chunk is usually carrying one or two things nobody meant to ship.

## Images with no dimensions

```tsx
<img src={url} />
```

The page reflows as each image loads — content jumps under the user's cursor mid-click. Set `width` and
`height` (or an aspect ratio), and `loading="lazy"` below the fold.
