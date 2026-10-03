# Anti-patterns: components

## The array index as a key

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

## Side effects during render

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

## The boolean prop explosion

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

## `useState` initialized from a prop, then expected to track it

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

## The uncontrolled-to-controlled flip

```tsx
const [value, setValue] = useState<string | undefined>(user?.name);   // undefined on first render
<input value={value} onChange={...} />
```

React logs "A component is changing an uncontrolled input to be controlled". Default it:
`useState(user?.name ?? '')`.

## Defining a component inside a component

```tsx
function Page() {
  function Row({ item }) { return <li>{item.name}</li>; }    // a NEW component type every render
  return <ul>{items.map(i => <Row key={i.id} item={i} />)}</ul>;
}
```

React compares component *types*. A new function identity each render means a different type, so React
unmounts and remounts the whole subtree every time the parent renders — losing all its state and DOM,
and destroying performance. Move `Row` out to module scope.

## `dangerouslySetInnerHTML` with anything a user typed

```tsx
<div dangerouslySetInnerHTML={{ __html: comment.body }} />      // stored XSS
```

The name is the warning. If HTML must be rendered, sanitize it first (DOMPurify), on the server if you
have one.

## A `div` that pretends to be a button

```tsx
<div className="btn" onClick={submit}>Submit</div>
```

Not focusable, deaf to Enter and Space, no role, cannot be disabled. `<button type="submit">`.

## `cloneElement` to inject props

```tsx
{Children.map(children, child => cloneElement(child, { isActive }))}
```

The child never declared `isActive`, the reader cannot see where it comes from, and wrapping any child
in a `<div>` silently breaks it. Use context.

## Spreading props you have not looked at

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

## `React.FC`

```tsx
const Button: React.FC<Props> = ({ children }) => ...;
```

It buys nothing, and the implicit `children` it used to provide was removed. Type the props parameter
directly: `function Button({ children }: Props)`.
