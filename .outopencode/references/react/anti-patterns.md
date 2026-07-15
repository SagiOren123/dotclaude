# Anti-patterns: react

Part of the React deep dive. Siblings: `components.md`, `hooks.md`, `state-and-data.md`, `forms.md`,
`performance.md`, `checklist.md`. Worked wrong-code → why it breaks → right-code examples, grouped by
topic.

## Components

### The array index as a key

```tsx
{orders.map((order, i) => <OrderRow key={i} order={order} />)}
```

Delete the first order. Every index shifts down by one. React sees "the component with key 0 still
exists" and **reuses its DOM node and its state** for what is now a different order — so the expanded
row, the checked box, the half-typed input, and the running animation all stay where they were, now
attached to the wrong record.

Nothing warns you. It looks fine until the list changes.

```tsx
{orders.map((order) => <OrderRow key={order.id} order={order} />)}
```

### Side effects during render

```tsx
function Cart({ items }: Props) {
  document.title = `Cart (${items.length})`;      // the DOM, during render
  analytics.track('cart_viewed');                 // fires twice in StrictMode, and on every re-render
  items.sort((a, b) => a.price - b.price);        // mutates the caller's array
  return <List items={items} />;
}
```

React may render a component twice, or start a render and throw it away. Anything observable from
render must be pure. Sorting belongs on a copy (`[...items].sort()`), the title in an effect, and the
analytics call in the handler or effect that actually corresponds to the event.

### The boolean prop explosion

```tsx
<Button primary secondary danger large small loading disabled iconOnly />
```

Mutually exclusive things modelled as independent booleans: `primary secondary` is now reachable and
meaningless, and `Button`'s render is a tangle of precedence rules nobody wrote down.

```tsx
type Props = {
  variant: 'primary' | 'secondary' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
} & React.ComponentProps<'button'>;
```

### `useState` initialized from a prop, then expected to track it

```tsx
function Editor({ initialValue }: Props) {
  const [value, setValue] = useState(initialValue);   // captured once, ignored forever after
}
```

The parent changes `initialValue` and nothing happens. Adding an effect to sync it is the wrong fix
(two renders, one stale frame). If the component should reset when the input changes, remount it:

```tsx
<Editor key={documentId} initialValue={value} />
```

### The uncontrolled-to-controlled flip

```tsx
const [value, setValue] = useState<string | undefined>(user?.name);   // undefined on first render
<input value={value} onChange={...} />
```

React logs "A component is changing an uncontrolled input to be controlled". Default it:
`useState(user?.name ?? '')`.

### Defining a component inside a component

```tsx
function Page() {
  function Row({ item }) { return <li>{item.name}</li>; }    // a NEW component type every render
  return <ul>{items.map(i => <Row key={i.id} item={i} />)}</ul>;
}
```

React compares component *types*. A new function identity each render means a different type, so React
unmounts and remounts the whole subtree every time the parent renders — losing all its state and DOM,
and destroying performance. Move `Row` out to module scope.

### `dangerouslySetInnerHTML` with anything a user typed

```tsx
<div dangerouslySetInnerHTML={{ __html: comment.body }} />      // stored XSS
```

The name is the warning. If HTML must be rendered, sanitize it first (DOMPurify), on the server if you
have one.

### A `div` that pretends to be a button

```tsx
<div className="btn" onClick={submit}>Submit</div>
```

Not focusable, deaf to Enter and Space, no role, cannot be disabled. `<button type="submit">`.

### `cloneElement` to inject props

```tsx
{Children.map(children, child => cloneElement(child, { isActive }))}
```

The child never declared `isActive`, the reader cannot see where it comes from, and wrapping any child
in a `<div>` silently breaks it. Use context.

### Spreading props you have not looked at

```tsx
function Input(props: any) {
  return <input {...props} />;      // `any` plus a spread: no type checks anything, ever
}
```

Type the props, pull out what you handle, and spread the documented rest:

```tsx
function Input({ label, className, ...rest }: React.ComponentProps<'input'> & { label: string }) {
  return <input className={cx(styles.input, className)} {...rest} />;
}
```

### `React.FC`

```tsx
const Button: React.FC<Props> = ({ children }) => ...;
```

It buys nothing, and the implicit `children` it used to provide was removed. Type the props parameter
directly: `function Button({ children }: Props)`.

## Hooks

### The effect that should have been a derivation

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

### The dependency removed to stop a loop

```tsx
useEffect(() => {
  setData(transform(data));
}, []);                        // eslint-disable-next-line react-hooks/exhaustive-deps
```

The loop is gone because the effect now runs once, against the *first* render's `data`, forever. Every
subsequent update is ignored. You did not fix the loop — you froze it.

Find the real cause: an object recreated each render, or an effect writing the state it reads.

### The missing cleanup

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

### "Fixing" StrictMode's double invoke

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

### Fetching in an effect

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

Better: a caching library. See the State & data section.

### The effect that reacts to a click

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

### The effect that syncs a prop to state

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

### The stale closure in an interval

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

### Mutating state

```tsx
items.push(item);
setItems(items);            // same array identity — React does not re-render
```

```tsx
setItems([...items, item]);
```

### A conditional hook

```tsx
if (user) {
  const [name, setName] = useState(user.name);    // shifts every later hook's index when `user` flips
}
```

Hooks are matched by call order. Move the condition inside the hook, or split the component.

### `useRef` as "state that doesn't re-render"

```tsx
const count = useRef(0);
count.current++;                 // the UI never updates, and nobody can see why
return <span>{count.current}</span>;
```

A ref is for values React does not need to render. If it appears in the JSX, it is state.

### `useMemo` / `useCallback` on everything

```tsx
const handleClick = useCallback(() => setOpen(true), []);
const label = useMemo(() => `${count} items`, [count]);
```

With React Compiler on, this is noise: it is already memoized, more precisely than this, and each
hand-written memo is a dependency array to get wrong. On plain 18.x without the Compiler these are
legitimate — but only at a profiled cost, not on every callback and string template by reflex. See the
Performance section.

## State & data

### Fetching into `useState`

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

### The response race

```tsx
useEffect(() => {
  fetch(`/api/search?q=${query}`).then(r => r.json()).then(setResults);
}, [query]);
```

Type `ab`, then `abc`. Both are in flight. If `ab` is slower it lands *last* and overwrites `abc`'s
results — the UI shows results for a query that is no longer in the box. No error, no warning.

Abort on cleanup, or use a query library, which keys the request and discards stale responses.

### Copying the query cache into state

```tsx
const { data } = useQuery({ queryKey: ['orders'], queryFn: fetchOrders });
const [orders, setOrders] = useState(data);       // captured once; never updates again
```

`useState`'s argument is the *initial* value. When the query revalidates, `orders` does not change. You
now have a stale copy of a cache that was working perfectly.

`data` is the state. If you need an editable copy, call it a `draft` and manage it deliberately.

### Filters in component state

```tsx
const [status, setStatus] = useState('all');
const [page, setPage] = useState(1);
```

Not shareable, not bookmarkable, lost on reload, and the Back button leaves the page instead of undoing
the filter. This is `?status=…&page=…`.

### Mirroring the URL into state

```tsx
const [params] = useSearchParams();
const [status, setStatus] = useState(params.get('status'));
```

Two sources of truth for one value; they diverge on Back, on a pasted link, on a reload. Read the URL
during render.

### A mutation that does not invalidate

```tsx
useMutation({ mutationFn: createOrder });      // and nothing else
```

The order is created; the list still shows the old data; the user assumes it failed and clicks again. Add
`onSuccess: () => queryClient.invalidateQueries({ queryKey: ['orders'] })`.

### An incomplete query key

```tsx
useQuery({
  queryKey: ['orders'],                        // does not mention `status`
  queryFn: () => fetchOrders({ status }),      // but the fetch depends on it
});
```

Every filter writes to the same cache entry, so switching filters serves the previous filter's data — and
may not even refetch. The key must contain everything the function reads. It is the dependency array, and
it has the same failure mode.

### Server data in Redux

```tsx
dispatch(fetchOrders());        // a thunk, a reducer, a loading flag, an error flag, by hand
```

You have hand-rolled a cache with no expiry, no dedupe, no revalidation, and a great deal of boilerplate.
Server data belongs in a query cache. Redux (or Zustand) is for genuinely global *client* state.

### One giant context

```tsx
<AppContext value={{ user, theme, cart, sidebarOpen, notifications, setX, setY }}>
```

Every consumer re-renders when any of it changes — so opening the sidebar re-renders the component that
only wanted the user's name. Split by change frequency, and let the rarely-changing values sit still.

### An unstable context value

```tsx
<ThemeContext value={{ theme, setTheme }}>     // a new object identity every render
```

Every consumer re-renders every time the provider re-renders, even when `theme` is unchanged. The
compiler handles this for you; without it, memoize the value.

### Global by default

```tsx
const useStore = create(() => ({ isModalOpen: false }));   // used by exactly one component
```

State that one component owns belongs in that component. A store is for state whose owner is genuinely
"the app" — and reaching for it early is how a codebase ends up unable to say who changes what.

### Derived state, stored

```tsx
const [total, setTotal] = useState(0);
useEffect(() => { setTotal(items.reduce((s, i) => s + i.price, 0)); }, [items]);
```

An extra render, a stale frame, and a second source of truth. `const total = items.reduce(...)`.

## Forms

### The hand-rolled submit state

```tsx
const [isLoading, setIsLoading] = useState(false);
const [error, setError] = useState<string | null>(null);

async function onSubmit(e) {
  e.preventDefault();
  setIsLoading(true);
  try {
    await save(values);
  } catch (err) {
    setError(String(err));
  } finally {
    setIsLoading(false);
  }
}
```

Reimplemented per form, and the double-click is unhandled — click twice quickly and you submit twice,
because `isLoading` has not re-rendered the button yet.

On 18.x, route it through a mutation so the same triad isn't reimplemented per form:

```tsx
const { mutate, isPending } = useMutation({ mutationFn: save }); // button disabled={isPending}
```

On 19+, an Action does it and also blocks the double-submit:

```tsx
const [state, formAction, isPending] = useActionState(save, { error: null });
```

React refuses to re-run an action that is already in flight, so the double-submit is gone too.

### Validation written twice

```tsx
interface FormValues { email?: string; }         // optional
const schema = z.object({ email: z.email() });   // required
```

The type and the rule disagree, and nothing catches it — the type is erased before the rule ever runs.
Write the schema and `z.infer` the type from it.

### Throwing a validation error

```tsx
async function action(prev: State, formData: FormData) {
  const parsed = Schema.parse(Object.fromEntries(formData));   // throws on invalid input
  ...
}
```

The user's typo takes them to an error boundary and destroys everything they typed. `safeParse`, and
**return** the errors so they get the form back with their input intact.

### Errors that are only visual

```tsx
{error && <p className="text-red-500">{error}</p>}
```

No `role="alert"`, so a screen reader never announces it. No `aria-describedby`, so it is not associated
with the input. No `aria-invalid`. And focus is still on the submit button, 400px below.

### `placeholder` as the label

```tsx
<input placeholder="Email" />
```

It disappears the moment they start typing, fails contrast requirements, is not read as the field's name,
and leaves the user unable to check what a field was once it is filled. Use a `<label>`.

### A button that submits when you did not mean it to

```tsx
<form>
  <button onClick={addItem}>Add another</button>     {/* submits the form */}
</form>
```

A `<button>` inside a `<form>` defaults to `type="submit"`. Every non-submit button needs
`type="button"`.

### `value` without `onChange`

```tsx
<input value={order.sku} />        // React: "provide onChange, or use defaultValue"
```

It is read-only, and the user's keystrokes vanish into nothing. If it should not change, that is
`readOnly`. If it is an initial value, that is `defaultValue`.

### `value={undefined}` on first render

```tsx
const [name, setName] = useState<string>();      // undefined
<input value={name} onChange={...} />            // uncontrolled -> controlled warning
```

`useState('')`.

### Index keys in a dynamic field list

```tsx
{fields.map((field, i) => <input key={i} {...register(`items.${i}.sku`)} />)}
```

Remove row 1 and every subsequent row's index shifts — so React reuses the DOM node, and the value the
user typed in row 2 is now displayed in row 1. `key={field.id}`.

### Controlling an input that has no reason to be controlled

```tsx
const [sku, setSku] = useState('');
const [qty, setQty] = useState('');
const [notes, setNotes] = useState('');
// ... eleven more, each re-rendering the whole form on every keystroke
```

Nothing reacts to these as they are typed. They are `<input name="sku" />`, read from `FormData` on
submit.

### Debouncing the input value itself

```tsx
const debouncedSetQuery = useMemo(() => debounce(setQuery, 300), []);
<input value={query} onChange={e => debouncedSetQuery(e.target.value)} />
```

The character the user typed does not appear for 300ms. The input feels broken. Keep the value immediate
and debounce the *search*, not the keystroke.

### Trusting client validation

```tsx
if (!isValid) return;      // and the server accepts whatever it is sent
await api.create(values);
```

Client validation is a courtesy to the user. Anyone can POST directly. The same schema must run on the
server — which is the entire reason to have one schema.

## Performance

### Memoizing everything, on faith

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
arrays for you to get wrong. Without the Compiler (plain 18.x), the fix isn't to keep all of it — it's to
delete the memoization that no profile asked for and keep only what a measurement justifies.

### `memo()` with unstable props

```tsx
const Row = memo(OrderRow);

<Row order={order} style={{ padding: 8 }} onSelect={() => select(order.id)} />
```

`memo` compares props shallowly. `style` and `onSelect` are new every render, so the comparison always
fails and the component re-renders anyway — you have added a comparison and gained nothing. `memo` around
a component whose props are unstable is pure cost.

### Optimizing without measuring

```tsx
// "This looked slow."
export default memo(Header, (prev, next) => prev.title === next.title);
```

A custom comparator on a component that renders in 0.2ms. Meanwhile the actual problem is a 2MB bundle,
or an unvirtualized list, or a request waterfall — none of which memoization touches. Profile, then act.

### Deleting the memos before turning the compiler on

Removing `useMemo` and `useCallback` in a codebase where the compiler is *not* yet enabled removes the
only memoization there is. Enable it, verify it, *then* clean up.

### Rendering the whole list

```tsx
{orders.map(order => <OrderRow key={order.id} order={order} />)}     // orders.length === 12000
```

Twelve thousand components, twelve thousand DOM nodes. No memoization strategy survives this. Virtualize.

### State at the top of the page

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

### One context holding everything

```tsx
<AppContext value={{ user, theme, cart, sidebarOpen, notifications }}>
```

Every consumer re-renders when any field changes. Opening the sidebar re-renders the component that just
wanted the user's name. Split by change frequency.

### An unstable context value

```tsx
<ThemeContext value={{ theme, setTheme }}>       // new object identity every render
```

Every consumer re-renders whenever the provider does, even when `theme` has not changed.

### A transition used to fix a slow render

```tsx
startTransition(() => setRows(tenThousandRows));
```

The render is still slow — the transition only makes it interruptible, so the input stays responsive
while the jank happens. It is a responsiveness tool, not a speed tool. If the render is slow because of
volume, virtualize.

### Importing a library for one function

```tsx
import _ from 'lodash';                    // the whole library into the bundle
const unique = _.uniq(items);
```

```tsx
const unique = [...new Set(items)];        // no dependency at all
```

Check the bundle report. The initial chunk is usually carrying one or two things nobody meant to ship.

### Images with no dimensions

```tsx
<img src={url} />
```

The page reflows as each image loads — content jumps under the user's cursor mid-click. Set `width` and
`height` (or an aspect ratio), and `loading="lazy"` below the fold.
