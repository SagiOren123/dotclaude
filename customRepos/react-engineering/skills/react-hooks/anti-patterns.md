# Anti-patterns: hooks

## The effect that should have been a derivation

```tsx
const [visibleItems, setVisibleItems] = useState<Item[]>([]);

useEffect(() => {
  setVisibleItems(items.filter(i => i.active));
}, [items]);
```

React renders with the *old* `visibleItems`, then runs the effect, then re-renders with the new ones.
Every change costs two renders and shows one stale frame. And now two things claim to know which items
are visible.

```tsx
const visibleItems = items.filter(i => i.active);
```

## The dependency removed to stop a loop

```tsx
useEffect(() => {
  setData(transform(data));
}, []);                        // eslint-disable-next-line react-hooks/exhaustive-deps
```

The loop is gone because the effect now runs once, against the *first* render's `data`, forever. Every
subsequent update is ignored. You did not fix the loop — you froze it.

Find the real cause: an object recreated each render, or an effect writing the state it reads.

## The missing cleanup

```tsx
useEffect(() => {
  socket.on('message', handleMessage);       // never removed
}, [roomId]);
```

Every `roomId` change adds a listener and keeps the old one. StrictMode's double-mount reveals it
instantly — two handlers on first load.

```tsx
useEffect(() => {
  socket.on('message', handleMessage);
  return () => socket.off('message', handleMessage);
}, [roomId]);
```

## "Fixing" StrictMode's double invoke

```tsx
const didMount = useRef(false);

useEffect(() => {
  if (didMount.current) return;      // suppressing the symptom
  didMount.current = true;
  connect();
}, []);
```

The double invoke is a **test**, and this code silences it. It exists to prove your effect cleans up. If
running it twice breaks the app, running it twice in production — which happens, on every re-mount —
will break it too. Write the cleanup instead.

## Fetching in an effect

```tsx
useEffect(() => {
  fetch(`/api/search?q=${query}`)
    .then(r => r.json())
    .then(setResults);
}, [query]);
```

No cache, no dedupe, no retry, no revalidation — and a **race**: type "ab" then "abc", and if "ab"'s
response is slower, it lands last and the UI shows results for a query the user has already changed. At
minimum, abort:

```tsx
const controller = new AbortController();
fetch(url, { signal: controller.signal }) /* ... */;
return () => controller.abort();
```

Better: a caching library. See `~/gitClones/dotclaude/customRepos/react-engineering/skills/react-state-and-data/`.

## The effect that reacts to a click

```tsx
useEffect(() => {
  if (submitted) {
    showToast('Saved');
    navigate('/orders');
  }
}, [submitted]);
```

The user's click caused this — so it belongs in the click handler, where it runs immediately, once, and
does not need a state flag to exist at all.

```tsx
async function handleSubmit() {
  await save();
  showToast('Saved');
  navigate('/orders');
}
```

## The effect that syncs a prop to state

```tsx
const [value, setValue] = useState(props.value);

useEffect(() => {
  setValue(props.value);          // re-render, then re-render again
}, [props.value]);
```

To reset state when a prop changes, remount with a `key`:

```tsx
<Editor key={documentId} initialValue={value} />
```

## The stale closure in an interval

```tsx
useEffect(() => {
  const id = setInterval(() => setCount(count + 1), 1000);   // `count` is 0, forever
  return () => clearInterval(id);
}, []);
```

The interval closes over the first render's `count`. It increments 0 to 1, a thousand times.

```tsx
setInterval(() => setCount(c => c + 1), 1000);      // the updater always sees the current value
```

## Mutating state

```tsx
items.push(item);
setItems(items);            // same array identity — React does not re-render
```

```tsx
setItems([...items, item]);
```

## A conditional hook

```tsx
if (user) {
  const [name, setName] = useState(user.name);    // shifts every later hook's index when `user` flips
}
```

Hooks are matched by call order. Move the condition inside the hook, or split the component.

## `useRef` as "state that doesn't re-render"

```tsx
const count = useRef(0);
count.current++;                 // the UI never updates, and nobody can see why
return <span>{count.current}</span>;
```

A ref is for values React does not need to render. If it appears in the JSX, it is state.

## `useMemo` / `useCallback` on everything

```tsx
const handleClick = useCallback(() => setOpen(true), []);
const label = useMemo(() => `${count} items`, [count]);
```

With React Compiler on, this is noise: it is already memoized, more precisely than this. Each hand-written
memo is a dependency array to get wrong. See `~/gitClones/dotclaude/customRepos/react-engineering/skills/react-performance/`.
