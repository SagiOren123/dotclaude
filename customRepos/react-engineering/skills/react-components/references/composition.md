# Composition

## The prop explosion, and the cure

A component grows props the way a codebase grows features — one at a time, each reasonable:

```tsx
<Card
  title="Orders"
  subtitle="This month"
  showHeader
  headerIcon={<Icon />}
  headerAction={<Button />}
  footerText="12 total"
  showFooter
  footerAlign="right"
  bordered
  compact
/>
```

Every new requirement adds a prop and a conditional inside `Card`. The component now knows about headers,
icons, actions, footers, and alignment — none of which are its business.

`children` and slots invert it. The caller composes; the component only arranges:

```tsx
<Card>
  <Card.Header>
    <Icon />
    <h2>Orders</h2>
    <Button />
  </Card.Header>
  <Card.Body>…</Card.Body>
  <Card.Footer align="right">12 total</Card.Footer>
</Card>
```

`Card` no longer has an opinion about what goes in a header. The next requirement adds no props at all.

## Slots for more than one hole

`children` is one slot. When you need several, take them as props — they are just JSX:

```tsx
type LayoutProps = {
  sidebar: React.ReactNode;
  header: React.ReactNode;
  children: React.ReactNode;
};

function Layout({ sidebar, header, children }: LayoutProps) {
  return (
    <div className="grid">
      <aside>{sidebar}</aside>
      <header>{header}</header>
      <main>{children}</main>
    </div>
  );
}
```

This is also the trick that keeps a stateful wrapper from re-rendering its content: children passed in
as props are created by the *parent*, so the wrapper's own state changes do not re-render them.

## Compound components

When several pieces share implicit state — tabs, an accordion, a select — put the state in the parent and
let the children read it from context. The caller gets a declarative API with no wiring:

```tsx
const TabsContext = createContext<{ active: string; setActive: (id: string) => void } | null>(null);

export function Tabs({ defaultTab, children }: Props) {
  const [active, setActive] = useState(defaultTab);
  return (
    <TabsContext value={{ active, setActive }}>     {/* React 19: <Context> is the Provider */}
      {children}
    </TabsContext>
  );
}

function useTabs() {
  const ctx = useContext(TabsContext);
  if (!ctx) throw new Error('Tabs.* must be used inside <Tabs>');   // a real error message
  return ctx;
}

Tabs.Trigger = function Trigger({ id, children }: TriggerProps) {
  const { active, setActive } = useTabs();
  return (
    <button role="tab" aria-selected={active === id} onClick={() => setActive(id)}>
      {children}
    </button>
  );
};
```

```tsx
<Tabs defaultTab="overview">
  <Tabs.Trigger id="overview">Overview</Tabs.Trigger>
  <Tabs.Panel id="overview">…</Tabs.Panel>
</Tabs>
```

Two details that make it hold together: React 19 lets you render `<Context>` directly as the provider
(`<Context.Provider>` still works), and the `useTabs` guard turns "used outside the parent" from a
confusing null-dereference into a sentence.

## Render props, when the caller needs the state

Rare now — a custom hook is usually the better answer, because it does not add a component to the tree.
Reach for a render prop only when the logic must own some JSX:

```tsx
<VirtualList items={rows}>
  {(row) => <OrderRow order={row} />}
</VirtualList>
```

If the caller only needs *values*, give them a hook (`useVirtualList(rows)`), not a component.

## `cloneElement` is a smell

```tsx
{React.Children.map(children, child => cloneElement(child, { active }))}
```

It injects props the child never declared, breaks if a caller wraps a child in anything, and is
invisible from the call site — the reader cannot tell where `active` came from. Context is the
supported way to pass implicit state to descendants.

## When to split a component

Split when:

- it has more than one reason to change;
- part of it re-renders on state the rest does not care about;
- a piece is genuinely reused somewhere else;
- the JSX has grown a branch you have to hold in your head.

Do **not** split merely to shorten a file. Each split adds a name to learn, a file to open, and a prop
interface to keep in sync. A 150-line component that does one thing beats five 30-line components that
only exist together.
