# Component design

## Render is pure

Given the same props and state, a component returns the same JSX and touches nothing else. React relies
on this: it may call your component twice (StrictMode does), bail out of a render, or discard one it
started.

```tsx
function Cart({ items }: Props) {
  items.push(newItem);                 // mutating a prop
  total += price;                      // mutating a module variable
  document.title = 'Cart';             // touching the DOM during render
  const id = Math.random();            // a different value every render
  return <ul>...</ul>;
}
```

Every line above is a bug. Compute from the inputs; put effects in effects, and events in handlers.

```tsx
function Cart({ items }: Props) {
  const total = items.reduce((sum, i) => sum + i.price, 0);   // derived, pure
  return <ul>...</ul>;
}
```

Generating an id during render deserves its own mention: use `useId()` when you need a stable one for
`htmlFor`/`aria-describedby`.

## Keys come from the data

```tsx
{items.map((item, i) => <Row key={i} item={item} />)}      // wrong
{items.map((item) => <Row key={item.id} item={item} />)}   // right
```

A key tells React **which item this is** across renders. The index says "the thing in position 2" — so
when you delete the first row, every index shifts, and React concludes that row 2's component should
now render row 1's data *while keeping its existing state*. The DOM node, the input's uncontrolled
value, the CSS animation, the checkbox — all stay put, attached to the wrong record.

It is invisible until the list reorders, filters, or deletes. Which it will.

If the data genuinely has no id, generate one when you create the item — not during render.

## Type props so nonsense cannot compile

Optional props that only make sense together are a trap for the caller:

```tsx
type Props = {
  variant?: 'link' | 'button';
  href?: string;                  // required if variant is 'link'... but nothing says so
  onClick?: () => void;           // required if variant is 'button'
};

<Anchor variant="link" onClick={fn} />     // compiles. Does nothing.
```

A discriminated union makes the relationship explicit, and TypeScript enforces it:

```tsx
type Props =
  | { variant: 'link'; href: string }
  | { variant: 'button'; onClick: () => void };

<Anchor variant="link" onClick={fn} />     // Error: onClick does not exist on the link variant
```

Extend the native element's props when you are wrapping one, so callers get `aria-*`, `data-*`, `type`,
and the rest for free:

```tsx
type ButtonProps = React.ComponentProps<'button'> & {
  variant?: 'primary' | 'secondary';
};

function Button({ variant = 'primary', className, ...rest }: ButtonProps) {
  return <button className={cx(styles[variant], className)} {...rest} />;
}
```

Do not use `React.FC`. It adds nothing, and its implicit `children` was removed anyway — type the props
object directly.

## Controlled or uncontrolled — pick one

**Uncontrolled**: the DOM owns the value. Simplest, and right for most forms.

```tsx
<input name="email" defaultValue={user.email} />        // read it from FormData on submit
```

**Controlled**: React owns the value. Needed when you must *react* to every keystroke — live validation,
a filtered list, a character counter.

```tsx
<input value={query} onChange={e => setQuery(e.target.value)} />
```

Switching between them at runtime is a warning and a bug:

```tsx
<input value={value ?? ''} />          // right: never undefined
<input value={value} />                // if `value` starts undefined, React logs
                                        // "changing an uncontrolled input to be controlled"
```

A controlled input with `value` and no `onChange` is read-only, and React will tell you so.

## Refs are an escape hatch

For focusing, measuring, scrolling, or driving a non-React widget:

```tsx
const inputRef = useRef<HTMLInputElement>(null);
inputRef.current?.focus();
```

Do not reach into a child's DOM to change what React should be rendering. If you find yourself setting
`ref.current.textContent`, the value belongs in state.

A ref **callback** runs on attach and detach, which is what you want for measuring:

```tsx
<div ref={node => {
  if (!node) return;
  const observer = new ResizeObserver(onResize);
  observer.observe(node);
  return () => observer.disconnect();      // React 19: a cleanup returned from a ref callback
}} />
```

## Error boundaries

A render error unmounts the whole tree by default — a blank white page. An error boundary catches it and
renders a fallback:

```tsx
<ErrorBoundary fallback={<ErrorState />}>
  <Suspense fallback={<Skeleton />}>
    <Orders />
  </Suspense>
</ErrorBoundary>
```

Put one around each independently-failing region (a widget, a route), not just one at the root — the
point is that the rest of the page survives. `react-error-boundary` is the standard implementation;
boundaries are the one thing that still requires a class component.

They do **not** catch errors in event handlers or async code. Those you handle where they happen.

## Small components, for a reason

Split when a component has more than one reason to change, or when a part of it re-renders for reasons
the rest does not care about. Do not split just to make files shorter — a component that exists only to
be small adds a layer of indirection and gives the reader another file to open.
