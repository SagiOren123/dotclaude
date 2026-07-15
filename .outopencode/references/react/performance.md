# Performance

Part of the React deep dive. Siblings: `components.md`, `hooks.md`, `state-and-data.md`, `forms.md`.

**Consider the React Compiler first — it's opt-in and supports React 17+.** Stable since v1.0 (Oct
2025), it memoizes more precisely than a human — including conditionally, which `useMemo` cannot
express. Most 18.x apps don't have it on yet, so know both worlds. With it on:

Old advice is now noise: wrapping every callback in `useCallback` (memoized for you; a hand-written
array just adds a place to get it wrong), wrapping expensive components in `memo()` (the compiler
memoizes at a finer grain than the component boundary), `useMemo`-ing every derived value (derive during
render, let the compiler cache it).

**Without the Compiler (plain 18.x), `useMemo`/`useCallback`/`memo` are the tools** — but earn each one
with a profile, not faith. Memoize a genuinely expensive computation, stabilize a prop/context value
that forces children to re-render, and wrap a heavy pure child in `memo()` once its props are stable.

What's still yours in both worlds: the *causes* of re-renders, bundle size, list length, and knowing
which one actually matters — which only a profile tells you. With the Compiler on, `useMemo`/
`useCallback`/`memo` occurrences should be rare and each justified by a profile (a wrong dependency
array is a stale-closure *correctness* bug traded for an imagined win).

**`memo()` fails silently when the prop changes anyway.** Shallow-compares props; `style={{margin:8}}`
or `onClick={() => …}` is a new object/function every render, so the compare always fails and `memo`
adds pure overhead. Fix the prop's identity (hoist it, or use the compiler), not the wrapper.

**Fix re-renders at the cause:** state living too high (colocate it with the component that needs it);
an un-split context (`state-and-data.md`); a store subscription used only inside a callback (read `.getState()` at call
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

A caching library (`state-and-data.md`) does this automatically per query key; a hand-rolled sequence of `await`s does
not. Check cheap sync conditions before an `await`, and defer an `await` into the branch that actually
uses its result.

**Bundle size**: import directly, not through barrel `index.ts` files (barrels force the bundler to walk
the whole module graph even with tree-shaking); `lazy()` + `Suspense` for heavy/rare components; defer
third-party scripts (analytics, widgets) until after hydration.

**Suspense placement**: boundaries close to the data, not at the route root — progressively reveal
content instead of one full-page spinner. Always pair with an Error Boundary above it (`components.md`). Reserve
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
