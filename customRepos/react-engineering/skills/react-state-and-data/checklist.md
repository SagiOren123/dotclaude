# Checklist: state and data

Run before calling the code done.

## Classification

- [ ] Every piece of state has been placed in one of the four homes: server cache, URL, client state, or derived
- [ ] Nothing stored could have been derived during render
- [ ] Nothing from the server is duplicated in `useState` (a named `draft` for editing is the one exception)

## Server state

- [ ] All fetching goes through a caching library — no `useEffect` + `fetch` + `setState`
- [ ] Every query key contains every value its `queryFn` reads
- [ ] Keys are hierarchical (`['orders']`, `['orders', id]`) so a subtree can be invalidated at once
- [ ] `staleTime` is set deliberately per query, not left at the default by accident
- [ ] Every mutation invalidates (or updates) the queries its write affects
- [ ] Optimistic updates cancel in-flight queries first, snapshot for rollback, and reconcile on settle
- [ ] Every query has a loading state and an error state in the UI

## URL state

- [ ] Filters, sort, pagination, active tab, and search live in the query string
- [ ] Search params are parsed and validated with defaults (a bad param degrades, never crashes)
- [ ] Changing a filter resets the page number
- [ ] Continuous adjustments use `replace`; discrete navigations use `push`
- [ ] No secrets, tokens, or large blobs are in the URL
- [ ] The URL is read during render, not copied into `useState`

## Client state

- [ ] State lives in the lowest component that needs it, lifted only to the closest common ancestor
- [ ] Contexts are split by change frequency; no single context carries everything
- [ ] Every context consumer hook throws a named error when used outside its provider
- [ ] A global store is used only for state that is genuinely global, changes often, and is not server or URL state
- [ ] External stores and browser APIs are read via `useSyncExternalStore`, with a cached `getSnapshot`
