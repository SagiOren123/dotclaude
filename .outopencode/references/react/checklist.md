# Checklist: react

Part of the React deep dive. Siblings: `components.md`, `hooks.md`, `state-and-data.md`, `forms.md`,
`performance.md`. Run the relevant section before calling code done — each subheading below is a
run-before-done checkbox list, grouped by topic.

## Components

### Purity

- [ ] Render reads props and state and returns JSX — no fetching, no mutation, no DOM access, no `Math.random()`
- [ ] No prop or state object is mutated (sort and map on copies)
- [ ] No component is defined inside another component
- [ ] Stable ids come from `useId()`, not from a counter or a random value

### Props

- [ ] Mutually exclusive options are a union (`variant`), not independent booleans
- [ ] Props that only make sense together are a discriminated union
- [ ] A component wrapping a native element extends `React.ComponentProps<'x'>`
- [ ] No `React.FC`; no `any`
- [ ] State initialized from a prop is either derived, or the component is reset with a `key`

### Lists

- [ ] Every `key` is a stable id from the data — never the array index
- [ ] Keys are unique among siblings

### Refs

- [ ] Ref forwarding uses `forwardRef` on 18.x; on 19+ `ref` is a plain prop and no new `forwardRef` is added
- [ ] Refs are used only for focus, measurement, scrolling, or non-React widgets — never to change rendered output

### Composition

- [ ] A component with five-plus configuration props has been re-cut around `children` and slots
- [ ] Shared implicit state uses context (a compound component), not `cloneElement`
- [ ] Context consumers throw a named error when used outside their provider

### Inputs and errors

- [ ] Every input is controlled or uncontrolled, and never switches (no `value={undefined}`)
- [ ] Each independently-failing region has an error boundary — not just the app root
- [ ] Every async boundary has both a loading and an error state

### Accessibility

- [ ] Every interactive element is a real `<button>` or `<a>`, not a `div` with `onClick`
- [ ] Every input has a real `<label>` (a placeholder is not a label)
- [ ] Errors carry `aria-invalid`, `aria-describedby`, and `role="alert"`
- [ ] Icon-only buttons have an `aria-label`; decorative icons are `aria-hidden`
- [ ] Headings run in order; landmarks (`main`, `nav`, `header`) are used
- [ ] Focus is visible, and moves sensibly after an element is removed
- [ ] The primary flow is operable with the keyboard alone
- [ ] `dangerouslySetInnerHTML` is either absent or sanitized

## Hooks

### Effects

- [ ] Every effect names an external system it synchronizes with (a socket, a listener, a timer, a browser API, a non-React widget)
- [ ] No effect exists only to compute a value from props or state
- [ ] No effect exists only to react to a user event — that logic is in the handler
- [ ] No effect fetches data (a caching library does)
- [ ] No effect syncs a prop into state — a `key` resets the component instead
- [ ] Every subscription, listener, timer, and observer returns a cleanup
- [ ] The app survives StrictMode's double mount without a `didMount` ref
- [ ] Non-reactive logic inside a reactive effect is kept out of the deps via a ref (18.x) or `useEffectEvent` (where available) — not silently omitted from the array
- [ ] `useLayoutEffect` is used only where a measurement must happen before paint

### Dependencies

- [ ] `eslint-plugin-react-hooks` passes with no disables
- [ ] No dependency was removed to stop a loop (the cause was fixed instead)
- [ ] Objects and functions used only inside an effect are declared inside it
- [ ] No effect sets the state it depends on

### State

- [ ] Nothing is in state that could be derived during render
- [ ] Invalid states are unrepresentable (a discriminated union, not a pile of booleans)
- [ ] `useReducer` where transitions have rules; `useState` where they do not
- [ ] Every update whose next value depends on the previous uses the updater form (`setX(x => …)`)
- [ ] Expensive initial state is passed as a function (`useState(() => …)`)
- [ ] No state is mutated in place — new objects and arrays
- [ ] `useRef` holds only values that are never rendered

### Custom hooks

- [ ] Every custom hook starts with `use` and owns one concern
- [ ] No hook is called conditionally (guard *inside* the hook instead)
- [ ] External stores are read with `useSyncExternalStore`, and `getSnapshot` returns a cached value

## State & data

### Classification

- [ ] Every piece of state has been placed in one of the four homes: server cache, URL, client state, or derived
- [ ] Nothing stored could have been derived during render
- [ ] Nothing from the server is duplicated in `useState` (a named `draft` for editing is the one exception)

### Server state

- [ ] All fetching goes through a caching library — no `useEffect` + `fetch` + `setState`
- [ ] Every query key contains every value its `queryFn` reads
- [ ] Keys are hierarchical (`['orders']`, `['orders', id]`) so a subtree can be invalidated at once
- [ ] `staleTime` is set deliberately per query, not left at the default by accident
- [ ] Every mutation invalidates (or updates) the queries its write affects
- [ ] Optimistic updates cancel in-flight queries first, snapshot for rollback, and reconcile on settle
- [ ] Every query has a loading state and an error state in the UI

### URL state

- [ ] Filters, sort, pagination, active tab, and search live in the query string
- [ ] Search params are parsed and validated with defaults (a bad param degrades, never crashes)
- [ ] Changing a filter resets the page number
- [ ] Continuous adjustments use `replace`; discrete navigations use `push`
- [ ] No secrets, tokens, or large blobs are in the URL
- [ ] The URL is read during render, not copied into `useState`

### Client state

- [ ] State lives in the lowest component that needs it, lifted only to the closest common ancestor
- [ ] Contexts are split by change frequency; no single context carries everything
- [ ] Every context consumer hook throws a named error when used outside its provider
- [ ] A global store is used only for state that is genuinely global, changes often, and is not server or URL state
- [ ] External stores and browser APIs are read via `useSyncExternalStore`, with a cached `getSnapshot`

## Forms

### Submission

- [ ] Submit goes through one owned mechanism — a mutation/form library on 18.x, `<form action={…}>` + `useActionState` on 19+ — not a hand-rolled `isLoading`/`error` pair
- [ ] On 19+, a nested submit button reads `useFormStatus` rather than taking a `pending` prop
- [ ] A double-click cannot submit twice
- [ ] Validation failures are surfaced as state, not thrown; only unrecoverable failures throw
- [ ] Optimistic updates come from the query cache (18.x) or `useOptimistic` (19+) — no ad-hoc hand-written rollback
- [ ] Every non-submit button inside the form has `type="button"`

### Validation

- [ ] One Zod schema is the source of both the rules and the TypeScript type (`z.infer`)
- [ ] The same schema runs on the server — client validation is treated as a convenience, not a control
- [ ] `z.coerce` is used for numbers and booleans (FormData values are strings)
- [ ] `safeParse`, not `parse`, in the action
- [ ] Validation fires on blur and on submit — not on every keystroke from the start

### Inputs

- [ ] Inputs are uncontrolled unless something must react to every keystroke
- [ ] No controlled input can receive `value={undefined}`
- [ ] `defaultValue` / `defaultChecked` for initial values; `readOnly` for genuinely fixed ones
- [ ] Dynamic field lists key on a stable id, never the array index
- [ ] A large or complex form uses React Hook Form; a simple one uses FormData — not both

### Accessibility

- [ ] Every input has a real `<label>` tied by `htmlFor`/`id` (a placeholder is not a label)
- [ ] Errors set `aria-invalid` and `aria-describedby` on the input
- [ ] Error messages have `role="alert"`
- [ ] Focus moves to the first invalid field (or to an error summary) on a failed submit
- [ ] Error text says what to do, not just what is wrong
- [ ] The form is fully operable with the keyboard, and submits on Enter

## Performance

### Memoization

- [ ] `eslint-plugin-react-hooks` passes — every diagnostic has been fixed, not suppressed
- [ ] **If the React Compiler is on:** manual `useMemo` / `useCallback` / `memo` have been removed (verified first)
- [ ] **If it isn't (plain 18.x):** each manual `useMemo` / `useCallback` / `memo` is justified by a profile, not written on faith
- [ ] Any remaining manual memo says why it exists

### Measurement

- [ ] A Profiler recording exists for the interaction being optimized
- [ ] Every component that re-renders does so for a reason you can state
- [ ] Nothing was optimized because it "looked slow"
- [ ] No component is memoized whose render time the Profiler shows as negligible

### Structure

- [ ] State lives in the lowest component that needs it — not at the top of the page
- [ ] Expensive subtrees are passed as `children` so a wrapper's state cannot re-render them
- [ ] Contexts are split by change frequency, and no context value is a fresh object each render
- [ ] No `memo()` sits on a component receiving inline objects or arrow functions as props

### Volume

- [ ] Every list that can exceed a few hundred rows is virtualized
- [ ] On 19+, hidden-but-expensive UI uses `<Activity>` rather than unmount/remount, where its state should survive (on 18.x, keep it mounted and toggle visibility)

### Loading

- [ ] Routes are code-split with `lazy` + `Suspense`
- [ ] Heavy interaction-gated components (editors, charts, pickers) are lazy
- [ ] The bundle report has been read, and the initial chunk carries only the first screen
- [ ] No library is imported whole for one function
- [ ] Independent requests fire in parallel — no waterfall
- [ ] Images have explicit dimensions and lazy-load below the fold
- [ ] Slow non-urgent updates are wrapped in `startTransition` / `useDeferredValue` so input stays responsive
