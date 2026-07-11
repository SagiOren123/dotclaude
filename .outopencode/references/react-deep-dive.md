# React — deep dive

Condensed reference for specifics beyond baseline component/hook/state/form/performance rules. Five
sections, one per domain. Read on demand — this is not a tutorial, it's a lookup surface.

## 1. Components

**Render must be pure**: same props/state → same output. No fetching, no mutation, no `document`
access, no random values, no ref writes during render. Side effects belong in handlers and effects only.

**React 19: `ref` is an ordinary prop.** `forwardRef` is legacy — do not write new ones, unwrap ones you
touch:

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
`react-error-boundary`); pair with Suspense (§5). **Portals** (`createPortal`) for anything that must
escape `overflow:hidden`/stacking contexts — modals, tooltips, toasts.

Verify: `grep -rn "key={index}\|key={i}" src` (empty), `grep -rn "forwardRef" src` (should shrink),
`grep -rn "onClick" src | grep -E "<(div|span)"` (each is a missing `<button>`).

## 2. Hooks

**The single highest-value question: what does this effect synchronize with outside React?** A socket,
a listener, a timer, a non-React widget — name it, or you don't want an effect.

Reach for something else first: filtering/sorting/deriving a value → compute it during render;
resetting state when a prop changes → `key={propValue}` on the component; fetching data → a caching
library (§3); reacting to a click → the `onClick` handler; notifying a parent when state changes → call
the parent callback in the *same* handler that set the state. An effect is correct for subscribing to a
store/event/socket (with cleanup) and for reading/writing the DOM after paint.

**Derive during render — don't mirror it into state.** State that mirrors state is two sources of truth
that will disagree:

```tsx
// Bad — extra render, one frame of stale `visible`
const [visible, setVisible] = useState<Item[]>([]);
useEffect(() => { setVisible(items.filter(i => i.active)); }, [items]);

// Good
const visible = items.filter(i => i.active);
```

**Dependency arrays don't lie — fix the cause, not the array.** Removing a dependency to stop a loop
hides the loop and buys a stale closure reading last render's props forever. Real causes: an
object/function recreated every render (hoist it, or use a primitive dep), or state written by the same
effect that reads it. When an effect must read a value without reacting to it, that read goes in
`useEffectEvent` — not out of the array:

```tsx
const onTick = useEffectEvent((count: number) => log(count, roomId)); // roomId not reactive here
useEffect(() => {
  const id = setInterval(() => onTick(count), 1000);
  return () => clearInterval(id);
}, [count]); // onTick excluded — useEffectEvent values are stable
```

**Cleanup is half the API, not an edge case.** A subscription without an unsubscribe leaks on every
re-run and unmount — and StrictMode double-mounts in dev, so you see two listeners immediately.

**State vs ref vs derived:** `useState` for a value that changes and should re-render; `useRef` for a
value that changes but must *not* re-render (timers, previous values, DOM nodes, accumulators read only
in handlers); derived (`const x = ...`, store nothing) for anything computable from props/state;
`useReducer` when several state fields change together via well-named transitions.

**Lazy init for expensive initial state:** `useState(() => parseTree(largeInput))` — the function form
runs once, not `useState(parseTree(largeInput))` which runs every render before being discarded.

**Custom hooks** own one concern, are named `use*` (lint depends on it), and may call other hooks but
must not conditionally skip them. Extract one only when the same hook sequence repeats in 2+ places —
not preemptively. `useSyncExternalStore` is the correct primitive for subscribing to any store outside
React (required for safe concurrent rendering — a manual subscription + `useState` can tear).

Verify: `pnpm lint` must be clean under `eslint-plugin-react-hooks` (flat config, v6, compiler rules on).
Every `useEffect` that calls `setState` on data derived from its own deps is a bug; every
`addEventListener`/`subscribe(`/`setInterval` needs a returned cleanup.

## 3. State and data

**Classify before you store.** Four kinds, four homes — most state bugs are a value living in the wrong
one:

**Server** (orders, current user) → a caching library (TanStack Query/SWR); the client holds a cache, not
a copy. **URL** (filters, sort, page, tab) → the query string — shareable, survives reload/back.
**Client** (modal open, wizard step, draft input) → `useState`, as local as possible. **Derived**
(filtered list, total, validity) → nowhere; compute it during render.

**Server data never goes in `useState`.** The moment you `setOrders(await res.json())` you own a second
copy that goes stale silently, doesn't revalidate on refocus, doesn't dedupe across components, and
shows empty on every mount. TanStack Query/SWR solve caching, dedupe, retry, and revalidation — a
hand-rolled effect solves none of them.

**The fetch-in-effect race is real, not theoretical.** Type "ab" then "abc" — two requests in flight; if
"ab" resolves last it overwrites "abc"'s results. Every hand-rolled fetch has this bug until aborted.
Caching libraries key by input and discard stale responses automatically.

**Filters/sort/pagination/active tab belong in the URL**, not `useState` — if a user can't send a link
that reproduces the view, or loses it on reload/back, it's in the wrong place: `?status=overdue&sort=
date&page=3`. Use typed parsing (zod/valibot) at the boundary reading `searchParams`.

**Lift only to the closest common ancestor.** Global state is what happens when nobody decided who owns
it. Decision tree: one component → local `useState`; parent + a few descendants → lift to nearest
common ancestor; distant branches with low-frequency reads (theme, auth, locale) → Context; distant
branches with high-frequency updates → external store (Zustand/Jotai/Redux Toolkit, via
`useSyncExternalStore` under the hood); from the server → server-state library, never application state.

**Split contexts by change frequency.** One `ThemeContext` + one `NotificationsContext` means a
notification update doesn't re-render theme consumers. A single fat context re-renders everything on
any change.

Verify: `grep -rn -A3 "useEffect" src | grep -E "fetch\(|axios\."` (each is a caching-library job);
`grep -rnE "useState.*(filter|sort|page|query|tab)" src` (each: should this be a search param?).

## 4. Forms

**Uncontrolled by default.** Let the DOM hold the value, read it from `FormData` on submit. Reach for
controlled only when you must react to every keystroke — live validation, a filtered list, a character
counter.

**Submit with an Action**, not `onSubmit` + `isLoading` + `try/catch` + `setError`:

```tsx
const [state, formAction, isPending] = useActionState(submitOrder, { error: null });
// <form action={formAction}><button disabled={isPending}>Save</button>{state.error && <p role="alert">…</p>}</form>
```

`<form action>`, `useActionState`, `useOptimistic`, `useFormStatus` are **React 19 core features, not
framework features** — the action is any async function; no server framework required, and they beat
the hand-rolled state triad outright (which usually bugs the pending flag on the error path, or double-
submits on a double-click).

`useFormStatus` reads `pending` in a nested submit button with no prop drilling:
`const { pending } = useFormStatus();`. `useOptimistic` gives instant feedback before the action
resolves: `const [optimistic, addOptimistic] = useOptimistic(messages, (s, m) => [...s, m]);`.

**One schema owns validation.** Write rules once in Zod, `z.infer` the TypeScript type from it, validate
with the same schema client-side and server-side. Three independent places (Zod rule, TS interface,
server check) drift silently — the type claims one thing while the runtime enforces another.

**Errors must be announced, not just colored.** `aria-invalid`, `aria-describedby` pointing at the
message, `role="alert"` on the message, and move focus to the first invalid field on submit. A red
border communicates nothing to a screen reader; a keyboard user who submits with an error and sees focus
stay put has no idea anything happened.

**Complex forms (multi-step, dynamic field arrays, cross-field validation)**: use React Hook Form or
TanStack Form. Hand-rolled state management for a form past trivial complexity is a maintenance trap.

Verify: `grep -rn "onSubmit" src` (each: could this be an Action?); `grep -rn "isLoading\|isSubmitting"
src` (each: `useActionState` gives you this); `grep -rn -B3 "role=\"alert\"" src | grep -c
"aria-describedby"` (every error needs both).

## 5. Performance

**Turn on the React Compiler first.** Stable since v1.0 (Oct 2025), it memoizes more precisely than a
human — including conditionally, which `useMemo` cannot express. With it on:

Old advice is now noise: wrapping every callback in `useCallback` (memoized for you; a hand-written
array just adds a place to get it wrong), wrapping expensive components in `memo()` (the compiler
memoizes at a finer grain than the component boundary), `useMemo`-ing every derived value (derive during
render, let the compiler cache it).

What's still yours: the *causes* of re-renders, bundle size, list length, and knowing which one actually
matters — which only a profile tells you. `useMemo`/`useCallback`/`memo` occurrences should be rare and
each justified by a profile, not written on faith (a wrong dependency array is a stale-closure
*correctness* bug traded for an imagined win).

**`memo()` fails silently when the prop changes anyway.** Shallow-compares props; `style={{margin:8}}`
or `onClick={() => …}` is a new object/function every render, so the compare always fails and `memo`
adds pure overhead. Fix the prop's identity (hoist it, or use the compiler), not the wrapper.

**Fix re-renders at the cause:** state living too high (colocate it with the component that needs it);
an un-split context (§3); a store subscription used only inside a callback (read `.getState()` at call
time instead of subscribing); subscribing to a raw collection instead of a derived boolean
(`cart.length > 0`) when only the boolean matters; a component defined *inside* another component (a new
type every render — unmounts and remounts its subtree; hoist it out).

**Waterfalls dominate perceived load time as much as re-renders do.** Independent requests fired
sequentially cost their full latency each; fired together they overlap:

```ts
// Sequential — 3x latency
const user = await getUser(id); const posts = await getPosts(id); const followers = await getFollowers(id);
// Parallel
const [user, posts, followers] = await Promise.all([getUser(id), getPosts(id), getFollowers(id)]);
```

A caching library (§3) does this automatically per query key; a hand-rolled sequence of `await`s does
not. Check cheap sync conditions before an `await`, and defer an `await` into the branch that actually
uses its result.

**Bundle size**: import directly, not through barrel `index.ts` files (barrels force the bundler to walk
the whole module graph even with tree-shaking); `lazy()` + `Suspense` for heavy/rare components; defer
third-party scripts (analytics, widgets) until after hydration.

**Suspense placement**: boundaries close to the data, not at the route root — progressively reveal
content instead of one full-page spinner. Always pair with an Error Boundary above it (§1). Reserve
space (skeleton/`min-height`) to avoid layout shift when the boundary resolves.

**`<Activity mode="visible|hidden">`** (React 19) keeps a hidden subtree's state and effects alive
instead of unmounting — cheaper than mount/unmount churn for tabs and accordions the user flips between.

**`useDeferredValue`** for expensive renders driven by fast-changing input (search-as-you-type):
`const deferred = useDeferredValue(query)` lets the input stay responsive while the expensive render
lags behind by one paint. `useTransition`/`startTransition` for non-urgent state updates that shouldn't
block the current interaction.

**Virtualize, don't memoize, long lists.** No memoization saves a component creating 10,000 DOM nodes —
use `@tanstack/react-virtual` or `react-window` once visible row count exceeds ~50 with non-trivial rows.
CSS `content-visibility: auto` is a cheap partial substitute when full virtualization isn't feasible: the
browser skips layout/paint for offscreen rows.

**Profile before touching anything.** React DevTools Profiler / Performance tracks tell you which
component re-rendered and why. A component that re-renders when nothing it displays changed is the bug —
find why before reaching for `memo`.

Verify: `pnpm build` and check the bundle report; `grep -rn "useMemo\|useCallback\|memo(" src | wc -l`
should be small and each justified; `grep -rn "\.map(" src` — inspect any list that can grow unbounded
for missing virtualization.
