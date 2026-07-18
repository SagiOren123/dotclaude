---
name: react-state-and-data
description: Manage state and data in a client-side React app to a consistent standard — server state in a caching library (TanStack Query/SWR) rather than useState, URL as the home for filters and pagination, client state lifted only as far as needed, context for slow-changing values, and a store only when prop-drilling genuinely hurts. Use when asked to fetch data, add caching or revalidation, choose a state management approach, add Redux/Zustand/Jotai/context, share state between components, put filters in the URL, or fix stale data and loading-spinner problems.
---

# State and Data

Produces an app with one owner per piece of state: the server owns server data, the URL owns what a link
should reproduce, and React owns only what is genuinely ephemeral.

The rules are in `~/gitClones/dotclaude/customRepos/react-engineering/CLAUDE.md`. This skill is how to apply them.

## Start here

1. **Classify the state before you store it.** Four kinds, four homes — the table below. Most state bugs
   are a piece of state living in the wrong one.
2. **Server data goes in a caching library**, never copied into `useState`. Caching, dedupe, retry,
   revalidation, and the request race are solved problems; a `useEffect` + `useState` pair solves none
   of them. `references/server-state.md`.
3. **Filters, sort, pagination, and the active tab go in the URL.** If a user cannot send a link that
   reproduces what they are looking at, the state is in the wrong place.
   `references/url-state.md`.
4. **Lift only to the closest common ancestor.** Global state is where state goes when nobody decided
   who owns it. `references/client-state.md`.
5. **Check `anti-patterns.md`**, then run `checklist.md`.

## The four kinds of state

| Kind | Example | Home |
|---|---|---|
| **Server** | Orders, the current user, anything from an API | TanStack Query / SWR. Owned by the server; the client holds a cache. |
| **URL** | Filters, sort, page, tab, search query | The query string. Shareable, bookmarkable, survives reload and back. |
| **Client** | Is the modal open, the current step of a wizard, a draft input | `useState`, as close to where it is used as possible. |
| **Derived** | The filtered list, the total, whether the form is valid | **Nowhere.** Compute it during render. |

Getting this table right removes most of the state-management argument. The remaining question — Redux
or Zustand or context — matters far less than people spend arguing about it, because once server state
and URL state leave, there is not much left.

## References

| File | Covers |
|---|---|
| `references/server-state.md` | TanStack Query, cache keys, staleness, mutations and invalidation, optimistic updates, the fetch-in-effect race |
| `references/url-state.md` | Search params as state, typed parsing, when not to use the URL |
| `references/client-state.md` | Lifting, context and its re-render cost, when a store earns its place, `useSyncExternalStore` |

## The three most often broken

**Server data copied into `useState`.** The moment you write `setOrders(await res.json())`, you own a
second copy of data the server also has — and it goes stale silently, does not revalidate when the
window refocuses, does not dedupe across components, and shows an empty list on every mount. The
library exists because all of that is real. `references/server-state.md`.

**The fetch-in-effect race.** Type "ab", then "abc". Two requests are in flight. If "ab"'s response is
slower, it arrives last and overwrites the results for "abc" — and the UI now shows results for a query
the user has already changed. Every hand-rolled fetch has this bug until it is aborted.
`references/server-state.md`.

**Filters in `useState`.** The user filters to "overdue, sorted by date, page 3", sends the link to a
colleague, and the colleague gets an unfiltered page 1. Reload, and the user loses it too. Back button?
Gone. It is `?status=overdue&sort=date&page=3`. `references/url-state.md`.

## Verify

```bash
pnpm lint && pnpm tsc --noEmit

# Data fetched into local state — each is a caching-library job:
grep -rn -A3 "useEffect" src --include=*.tsx | grep -E "fetch\(|axios\."

# Filters and pagination held in component state instead of the URL:
grep -rnE "useState.*(filter|sort|page|query|tab)" src --include=*.tsx    # inspect each
```

The state is right when: nothing from the server is duplicated in `useState`, every view a user would
want to share is reproducible from its URL, nothing is stored that could be derived, and every piece of
global state has a reason it could not live lower.
