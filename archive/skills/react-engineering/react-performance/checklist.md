# Checklist: performance

Run before calling the code done.

## The compiler

- [ ] React Compiler is enabled in the build
- [ ] `eslint-plugin-react-hooks` v6 passes — every bailout diagnostic has been fixed, not suppressed
- [ ] Manual `useMemo` / `useCallback` / `memo` have been removed (compiler on and verified first)
- [ ] Any remaining manual memo is justified by a profile, and says so

## Measurement

- [ ] A Profiler recording exists for the interaction being optimized
- [ ] Every component that re-renders does so for a reason you can state
- [ ] Nothing was optimized because it "looked slow"
- [ ] No component is memoized whose render time the Profiler shows as negligible

## Structure

- [ ] State lives in the lowest component that needs it — not at the top of the page
- [ ] Expensive subtrees are passed as `children` so a wrapper's state cannot re-render them
- [ ] Contexts are split by change frequency, and no context value is a fresh object each render
- [ ] No `memo()` sits on a component receiving inline objects or arrow functions as props

## Volume

- [ ] Every list that can exceed a few hundred rows is virtualized
- [ ] Hidden-but-expensive UI uses `<Activity>` rather than unmount/remount, where its state should survive

## Loading

- [ ] Routes are code-split with `lazy` + `Suspense`
- [ ] Heavy interaction-gated components (editors, charts, pickers) are lazy
- [ ] The bundle report has been read, and the initial chunk carries only the first screen
- [ ] No library is imported whole for one function
- [ ] Independent requests fire in parallel — no waterfall
- [ ] Images have explicit dimensions and lazy-load below the fold
- [ ] Slow non-urgent updates are wrapped in `startTransition` / `useDeferredValue` so input stays responsive
