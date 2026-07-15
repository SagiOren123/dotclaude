# Components

Part of the React deep dive. Read on demand — this is not a tutorial, it's a lookup surface.
Siblings: `hooks.md`, `state-and-data.md`, `forms.md`, `performance.md`.

**Render must be pure**: same props/state → same output. No fetching, no mutation, no `document`
access, no random values, no ref writes during render. Side effects belong in handlers and effects only.

**Ref forwarding depends on your React version.** On **18.x**, forward a `ref` through a component with
`forwardRef`:

```tsx
const Input = React.forwardRef<HTMLInputElement, Props>((props, ref) => (
  <input ref={ref} {...props} />
));
```

**On React 19+, `ref` is an ordinary prop** — `forwardRef` is legacy there; don't write new ones, and
unwrap ones you touch:

```tsx
function Input({ ref, ...props }: Props & { ref?: React.Ref<HTMLInputElement> }) {
  return <input ref={ref} {...props} />;
}
```

**Compose, don't configure.** A fifth boolean prop is a signal, not a feature request — reach for
`children` and slots instead of a sixth:

```tsx
// Bad: <Button primary secondary large disabled loading icon iconOnly />
// Good: <Button variant="primary" size="large">{children}</Button>
```

Patterns, in order of preference for shared state/markup: **named slots** (`<Page header={<Nav/>}
sidebar={<Filters/>}>{children}</Page>`), **compound components** (parent owns state, children consume
via context — `<Tabs><Tabs.List>...`), **render props / function-as-child** (a custom hook is usually
cleaner now), **container/presentational split** (container owns fetching and handlers; presentational
is pure props-in, JSX-out).

**Keys must be a stable id from the data, never the array index.** Index-as-key is correct only until
the list reorders, filters, or is deleted from — then React reuses the DOM node (and the *state*) of
row N for whatever is now at position N. Checkbox state, input drafts, and animation state all silently
attach to the wrong record. `key={item.id}`, not `key={i}`.

**Illegal states unrepresentable.** A discriminated union on props beats optional fields the caller can
combine into nonsense:

```tsx
type ButtonProps =
  | { variant: "link"; href: string }
  | { variant: "action"; onClick: () => void };
```

**Accessibility is structural, not decorative.** A `<div onClick>` is not focusable, doesn't respond to
Enter/Space, announces nothing to a screen reader, and isn't in the tab order — `<button>` is one
element that gives you all four for free. Also: semantic HTML before ARIA; every input has a
`<label htmlFor>` or `aria-label`; `target="_blank"` needs `rel="noopener noreferrer"`; heading levels
don't skip; color is never the sole error indicator.

**Error boundaries** catch errors thrown during render/lifecycle/constructors of children — **not** in
event handlers or async code (those need their own try/catch). Still a class API (or
`react-error-boundary`); pair with Suspense (`performance.md`). **Portals** (`createPortal`) for anything that must
escape `overflow:hidden`/stacking contexts — modals, tooltips, toasts.

Verify: `grep -rn "key={index}\|key={i}" src` (empty), `grep -rn "forwardRef" src` (expected on 18.x;
should shrink once the project is on 19+), `grep -rn "onClick" src | grep -E "<(div|span)"` (each is a
missing `<button>`).
