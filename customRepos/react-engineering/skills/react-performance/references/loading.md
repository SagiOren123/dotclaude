# Loading, lists, and the bundle

Memoization makes renders cheaper. These four make the app *feel* fast, and they are usually where the
real wins are.

## Virtualize long lists

No memoization saves a component that creates 10,000 DOM nodes. Render only what is on screen:

```tsx
import { useVirtualizer } from '@tanstack/react-virtual';

function OrderList({ orders }: { orders: Order[] }) {
  const parentRef = useRef<HTMLDivElement>(null);

  const virtualizer = useVirtualizer({
    count: orders.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 48,
    overscan: 5,                        // render a few offscreen, so scrolling does not flash
  });

  return (
    <div ref={parentRef} style={{ height: 600, overflow: 'auto' }}>
      <div style={{ height: virtualizer.getTotalSize(), position: 'relative' }}>
        {virtualizer.getVirtualItems().map(item => (
          <div
            key={orders[item.index].id}
            style={{ position: 'absolute', top: 0, transform: `translateY(${item.start}px)`, height: item.size }}
          >
            <OrderRow order={orders[item.index]} />
          </div>
        ))}
      </div>
    </div>
  );
}
```

Twenty DOM nodes instead of ten thousand. The threshold is a few hundred rows — below that, do not
bother; above it, nothing else you do will matter as much.

## Code-split at the route, and at the heavy component

The initial bundle should carry the first screen and nothing else.

```tsx
const Analytics = lazy(() => import('./Analytics'));      // a route nobody visits on load
const Editor = lazy(() => import('./RichTextEditor'));    // 300KB, opened by a button

<Suspense fallback={<Skeleton />}>
  <Analytics />
</Suspense>
```

The candidates are the same in every app: routes, modals, rich text editors, charting libraries, date
pickers, PDF viewers, anything with a big dependency behind an interaction.

Read the bundle report before guessing (`vite build` prints chunk sizes;
`rollup-plugin-visualizer` shows what is *in* them). The answer is usually one library you forgot you
imported.

Prefetch on intent, so the split is invisible:

```tsx
<Link to="/analytics" onMouseEnter={() => import('./Analytics')} />
```

## `<Activity>` for hidden UI (React 19.2, stable)

New in 19.2. It lets you keep a part of the tree mounted but hidden — React pre-renders it at low
priority, and **preserves its state** while hidden.

```tsx
<Activity mode={tab === 'details' ? 'visible' : 'hidden'}>
  <DetailsPanel />          {/* state, scroll position, and DOM survive being hidden */}
</Activity>
```

This is what you reach for instead of `{isVisible && <Panel />}` when re-mounting is expensive or when
the panel's state (scroll position, a half-filled form, an expanded row) should survive being hidden. The
hidden content is pre-rendered without competing with what is on screen.

## Transitions keep the UI responsive

Mark a slow update as non-urgent, and React keeps the input responsive while it renders:

```tsx
const [isPending, startTransition] = useTransition();

function onChange(e) {
  setQuery(e.target.value);                              // urgent: the input must update now
  startTransition(() => setSearchResults(filter(e.target.value)));   // can be interrupted
}
```

`useDeferredValue` is the same idea, declaratively — it lets a heavy child lag behind a fast-changing
value:

```tsx
const deferredQuery = useDeferredValue(query);
<SlowResults query={deferredQuery} />      // renders at the old value until it catches up
```

Both fix *responsiveness* (the input stalls while a big list re-renders), not total work. If the render
is slow because there are 10,000 rows, virtualize — a transition just makes the jank interruptible.

## Images

Usually more bytes than all your JavaScript, and the cheapest thing to fix:

```tsx
<img
  src={url}
  width={400}
  height={300}          {/* explicit dimensions: no layout shift when it loads */}
  loading="lazy"        {/* below the fold: do not fetch until it is near */}
  decoding="async"
/>
```

`width`/`height` (or an aspect-ratio box) are what stop the page jumping as images arrive. Serve modern
formats and do not ship a 4000px image into a 400px box.

## What actually makes an app feel slow

In rough order of how often it is the real cause:

1. **Waterfalls** — request B waits for request A although it never needed it. Fire them in parallel.
2. **Bundle size** — the app cannot run until it downloads and parses.
3. **Unvirtualized lists.**
4. **Images.**
5. **Re-renders** — last, and usually the one people optimize first.
