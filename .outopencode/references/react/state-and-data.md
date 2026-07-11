# State and data

Part of the React deep dive. Siblings: `components.md`, `hooks.md`, `forms.md`, `performance.md`.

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
