---
name: react-performance
description: Make a React app fast to a consistent standard — React Compiler for automatic memoization instead of hand-written useMemo/useCallback/memo, re-renders fixed at the cause rather than papered over, list virtualization, code splitting with lazy and Suspense, <Activity> for pre-rendering hidden UI, and profiling before optimizing. Use when asked to fix slow rendering, reduce re-renders, adopt the React Compiler, remove or add memoization, virtualize a long list, reduce bundle size, code-split a route, or profile a component.
---

# React Performance

Produces speed you can attribute: the compiler handles memoization, re-renders are fixed where they
originate, and every optimization was preceded by a measurement.

The rules are in `~/gitClones/dotclaude/customRepos/react-engineering/CLAUDE.md`. This skill is how to apply them.

## Start here

1. **Turn on the React Compiler.** It is stable (v1.0, October 2025) and it memoizes automatically —
   more precisely than a human, including conditionally, which `useMemo` cannot do.
   `references/the-compiler.md`.
2. **Then delete the manual memoization.** With the compiler on, `useMemo`/`useCallback`/`memo` are
   noise that hides real bugs behind stale dependency arrays. `references/the-compiler.md`.
3. **Measure before you change anything.** The React DevTools Profiler and the Performance tracks tell
   you which component re-renders and why. Optimizing without that is guessing.
   `references/diagnosing.md`.
4. **Fix re-renders at the cause**, not with a `memo()` wrapper: state that lives too high, an unstable
   prop, a context whose value is new every render. `references/diagnosing.md`.
5. **Check `anti-patterns.md`**, then run `checklist.md`.

## The compiler changed the advice

Most React performance writing predates October 2025 and is now actively misleading:

| You will read | With the compiler on |
|---|---|
| "Wrap every callback in `useCallback`" | **No.** It is memoized for you. Hand-written memos add dependency arrays to get wrong. |
| "Wrap expensive components in `memo()`" | **No.** The compiler memoizes at a finer grain than the component boundary. |
| "`useMemo` every derived value" | **No.** Derive during render; the compiler handles the caching. |

What is still yours: the *causes* of re-renders, the size of the bundle, the length of the list, and
knowing which of those actually matters — which only a profile can tell you.

## References

| File | Covers |
|---|---|
| `references/the-compiler.md` | Turning it on, what it does, what it refuses to compile, removing manual memos |
| `references/diagnosing.md` | The Profiler, Performance tracks, why a component re-rendered, fixing the cause |
| `references/loading.md` | Code splitting, `lazy` + `Suspense`, virtualization, `<Activity>`, transitions, images |

## The three most often broken

**Memoizing on faith.** `useCallback` and `useMemo` everywhere, with no profile behind any of them. Each
one costs a dependency array — and a wrong array is a stale closure, which is a *correctness* bug traded
for an imagined performance win. With the compiler on, they are also redundant.
`references/the-compiler.md`.

**`memo()` on a component whose props change anyway.** `memo` compares props shallowly. If the parent
passes `style={{ margin: 8 }}` or `onClick={() => …}`, that is a new object or function every render, the
shallow compare always fails, and `memo` does nothing but add a comparison. Fix the prop.
`references/diagnosing.md`.

**Rendering ten thousand rows.** No amount of memoization saves a component that creates 10,000 DOM
nodes. Virtualize (TanStack Virtual, react-window) and render the twenty that are on screen.
`references/loading.md`.

## Verify

```bash
pnpm build       # check the bundle report: what is in the initial chunk that need not be?

# With the compiler on, these should be rare and each should be justified by a profile:
grep -rn "useMemo\|useCallback\|React.memo\|memo(" src --include=*.tsx | wc -l

# Long lists must be virtualized:
grep -rn "\.map(" src --include=*.tsx    # inspect any list that can grow unbounded
```

Then profile: React DevTools → Profiler → record an interaction. A component that re-renders when
nothing it displays has changed is the bug; find *why* it re-rendered before you touch anything.

Performance is done when: the compiler is on and the manual memos are gone, no component re-renders
without a reason you can state, long lists are virtualized, and the initial bundle carries only what the
first screen needs.
