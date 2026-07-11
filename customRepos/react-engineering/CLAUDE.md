# React Engineering

Non-negotiables for any React code. These apply whether or not a skill is active.

**Scope: client-side React.** No Server Components, no framework-owned server rendering. Everything
here assumes a React app that runs in the browser.

## Baseline

- **React 19.2** (19.2.x current). `ref` as a prop, `use()`, Actions, `useActionState`, `useOptimistic`, `useEffectEvent`, and `<Activity>` are all stable and all work in a plain client app.
- **React Compiler 1.0 is stable** (October 2025). Turn it on. It memoizes automatically, and more precisely than a human does — which retires most `useMemo`, `useCallback`, and `memo` from the codebase.
- TypeScript, `strict: true`. `any` is a bug you have not diagnosed yet.
- `eslint-plugin-react-hooks` v6, flat config, with the compiler-powered rules on. It catches the hook bugs that code review misses.

## Components

- A component renders from its props and state. **Render is pure**: no fetching, no subscriptions, no mutation, no reading the DOM. Those are effects, refs, or event handlers.
- Compose with `children` and slots rather than a `variant` prop that grows a new branch every sprint.
- **`ref` is an ordinary prop.** `forwardRef` is legacy — do not write new code with it.
- Lists are keyed by a **stable id from the data**. The array index is a bug that surfaces the first time the list reorders.
- Semantic HTML first. A `div` with an `onClick` has no focus, no keyboard, and no role — it is not a button.

## State

- **Derive, do not duplicate.** If a value can be computed from props or other state during render, compute it. State that mirrors other state will drift.
- **Server state is not client state.** Data owned by the server lives in a caching library (TanStack Query, SWR) — never copied into `useState`.
- **The URL is state.** Filters, sort, pagination, the active tab, the search query: put them in the query string, so a link reproduces the view.
- Lift state to the closest common ancestor, and no higher. Global is a last resort, not a starting point.
- Model state so invalid combinations cannot be represented — one `status` union beats four booleans that can contradict each other.

## Effects

- **`useEffect` synchronizes with something outside React** — a subscription, a browser API, a non-React widget. That is its entire job.
- **Transforming data for render is not an effect** — do it during render. **Handling a user event is not an effect** — do it in the handler.
- Every effect declares every dependency, and returns a cleanup when it subscribes. Non-reactive logic inside a reactive effect belongs in `useEffectEvent`.

## Data and forms

- Fetching is a caching library's job. A bare `useEffect` + `useState` + `fetch` has no cache, no dedupe, no retry, no revalidation, and a race condition the moment its input changes twice.
- Mutations are **Actions**: `<form action={fn}>`, `useActionState` for pending and error state, `useOptimistic` for the optimistic update. These work in a plain client app, and they replace the hand-rolled `onSubmit` + `isLoading` + `try`/`catch`.
- Every async boundary has a **loading state and an error state** — `<Suspense>` and an error boundary.
- Validate with a schema (Zod) at the boundary, and derive the TypeScript type from the schema rather than writing it twice.

## Performance

- **Do not hand-memoize.** With the compiler on, `useMemo`/`useCallback`/`memo` are noise that can hide a real bug. Measure first, and only then reach for one.
- Fix re-renders at the cause: state that lives too high, an unstable prop, a context whose value is a new object every render.
- Every list beyond a few hundred rows is virtualized.

## Where the reasoning lives

Rules above are terse on purpose. The authority and the exact wording behind each:

| Need | Skill |
|---|---|
| Component shape, composition, props, refs, keys, accessibility | `skills/react-components/` |
| Hooks discipline, effects, `useEffectEvent`, custom hooks | `skills/react-hooks/` |
| State modeling, server state, URL state, data fetching | `skills/react-state-and-data/` |
| Forms, validation, Actions, `useActionState`, optimistic UI | `skills/react-forms/` |
| The compiler, re-render diagnosis, Suspense, `<Activity>`, bundle size | `skills/react-performance/` |
