# Diagnosing

## Measure first

Every optimization applied without a measurement is a guess that costs readability. The three tools:

**React DevTools Profiler.** Record an interaction. It shows every component that rendered, how long it
took, and — with "Record why each component rendered" enabled in settings — *why*: which prop changed,
or that the parent re-rendered, or that a hook's state changed. That last column is the whole game.

**Performance tracks (React 19.2).** React now emits custom tracks into Chrome DevTools' Performance
panel: a **Scheduler** track showing React's work by priority, and a **Components** track showing what
rendered and which effects ran. This is the one to use when the problem is "the page janks" rather than
"this component is slow", because you see React's work alongside layout, paint, and script.

**The Highlight-updates toggle.** DevTools → Components → "Highlight updates when components render". A
box flashes around anything that re-renders. Type one character into a search box and watch the entire
page flash — that is a diagnosis in one second, with no setup.

## Why a component re-rendered

There are exactly four reasons. Identifying which one you have determines the fix.

| Reason | Fix |
|---|---|
| **Its own state changed** | Correct — that is the point. Unless the state is too high up. |
| **Its parent re-rendered** | Normal, and usually cheap. Only a problem if the child is expensive — and then the real fix is usually to move state down, or pass the child as `children`. |
| **A context it consumes changed** | Split the context by change frequency. |
| **A prop changed identity** | Fix the prop at the source. |

## Move state down

The most common structural cause: state lives at the top of a page, so every keystroke re-renders the
whole tree.

```tsx
function Page() {
  const [query, setQuery] = useState('');    // every keystroke re-renders ExpensiveChart
  return (
    <>
      <input value={query} onChange={e => setQuery(e.target.value)} />
      <Results query={query} />
      <ExpensiveChart />                     {/* does not care about `query` at all */}
    </>
  );
}
```

Push the state into the component that owns it:

```tsx
function SearchPanel() {              // the state lives here now
  const [query, setQuery] = useState('');
  return (
    <>
      <input value={query} onChange={e => setQuery(e.target.value)} />
      <Results query={query} />
    </>
  );
}

function Page() {
  return (
    <>
      <SearchPanel />
      <ExpensiveChart />              {/* Page never re-renders, so nor does this */}
    </>
  );
}
```

No memoization involved. The chart re-renders zero times instead of memoizing its way out of re-rendering
on every keystroke.

## Pass expensive subtrees as `children`

When the state genuinely must be in the wrapper, `children` keeps the subtree out of its render:

```tsx
function Wrapper({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return <div>{children}</div>;      // `children` was created by the PARENT — toggling `open`
}                                     // does not re-create it

<Wrapper>
  <ExpensiveTree />                   {/* rendered by the parent, not by Wrapper */}
</Wrapper>
```

The JSX for `ExpensiveTree` is created in the parent's render, not the wrapper's — so the wrapper's state
changes cannot re-render it. This is the trick behind most well-behaved layout and provider components.

## `memo()` and why it usually does nothing

`memo` skips a re-render **when the props are shallowly equal**. Which means it does nothing at all when
any prop is a fresh object or function each render:

```tsx
const Row = memo(OrderRow);

<Row
  order={order}
  style={{ padding: 8 }}          // new object every render — shallow compare fails
  onSelect={() => select(order)}  // new function every render — fails
/>
```

The comparison runs, fails, and the component re-renders anyway. You have added cost and gained nothing.

With the compiler on, the props are already stable and `memo` is redundant. Without it, fix the props at
the source rather than wrapping the child.

## The context that re-renders everything

```tsx
<AppContext value={{ user, theme, sidebarOpen, setSidebarOpen }}>
```

**Every** consumer re-renders when the value's identity changes — even a component that only reads
`user`. Toggling the sidebar re-renders the entire consuming tree.

Split by how often things change:

```tsx
<UserContext value={user}>            {/* ~never */}
  <SidebarContext value={sidebar}>    {/* often — and only its consumers pay */}
```

A store with selector subscriptions (Zustand) is the other answer: a component re-renders only when the
slice it selected changes.

## Do not fix what is not slow

A component that re-renders 60 times but takes 0.1ms each is not a problem, and "fixing" it costs you a
memo, a dependency array, and a chance at a stale closure. The Profiler's timings say what matters. React
is *fast*; a re-render is not, by itself, a bug.
