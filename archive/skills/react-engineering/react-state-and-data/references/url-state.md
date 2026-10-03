# The URL is state

## The test

**Could a user reasonably want to send this view to someone?** If yes, it belongs in the URL.

Filters. Sort order. Page number. The active tab. The search query. The id of the open detail panel.
All of it.

```tsx
const [status, setStatus] = useState('overdue');   // invisible to the browser
const [page, setPage] = useState(3);
```

The user filters, sorts, pages to 3, copies the link, sends it to a colleague — who opens an unfiltered
page 1. The user reloads and loses their place. They hit Back expecting to undo the filter, and leave the
page entirely.

```
/orders?status=overdue&sort=-date&page=3
```

Now the link works, reload works, Back works, and the browser history is a free undo stack. You wrote no
code to get any of that.

## Reading and writing

With React Router:

```tsx
import { useSearchParams } from 'react-router';

function Orders() {
  const [params, setParams] = useSearchParams();

  const status = params.get('status') ?? 'all';
  const page = Number(params.get('page') ?? 1);

  function setStatus(next: string) {
    setParams(prev => {
      const p = new URLSearchParams(prev);
      p.set('status', next);
      p.delete('page');           // a new filter invalidates the page number — reset it
      return p;
    }, { replace: true });        // replace: a filter tweak is not a history entry worth keeping
  }
}
```

Two details that make this behave the way users expect:

- **Reset dependent params.** Changing a filter while on page 5 must go back to page 1, or the user sees
  an empty list and thinks the filter is broken.
- **`replace` vs `push`.** Typing in a search box should not push a history entry per keystroke — Back
  would then need thirty presses. Use `replace` for continuous adjustments, `push` for discrete
  navigations.

## Parse it, do not trust it

The URL is user input. `page=abc`, `page=-1`, and `page=99999999` are all one edit away.

```tsx
const Params = z.object({
  status: z.enum(['all', 'open', 'overdue']).catch('all'),
  sort: z.string().catch('-date'),
  page: z.coerce.number().int().min(1).catch(1),
});

const { status, sort, page } = Params.parse(Object.fromEntries(params));
```

`.catch(default)` is what makes this safe: a garbage value falls back instead of throwing, so a mangled
link degrades to a sensible page rather than a white screen. You get a typed, validated object out of an
untyped string bag.

(Libraries like `nuqs` package this pattern up — typed search-param state with defaults and a `useState`-
shaped API.)

## Derive from the URL — do not mirror it into state

```tsx
const [params] = useSearchParams();
const [status, setStatus] = useState(params.get('status'));   // now there are two sources of truth
```

They will disagree — on Back, on a link, on a reload. The URL *is* the state; read it during render. The
only setter is the one that writes the URL.

## Keys, and refetching

Because the URL is state, it composes with everything else. The query key includes it:

```tsx
useQuery({
  queryKey: ['orders', { status, page, sort }],   // straight from the URL
  queryFn: () => fetchOrders({ status, page, sort }),
});
```

Navigate, and the key changes, and the data refetches. Back, and the key changes back — and the result is
served from cache, instantly.

## What does not belong in the URL

- **Secrets or tokens.** URLs are logged by servers, proxies, and analytics, and they end up in
  `Referer` headers.
- **Transient UI state** nobody would link to: whether a dropdown is open, a hover, an in-progress
  animation.
- **Large blobs.** A serialized 10KB object in the query string will hit a length limit somewhere
  unpleasant.
- **A draft the user has not committed.** Half-typed form text does not belong in history.

A modal is a judgement call and usually *does* belong: `?order=123` makes the open detail panel
linkable, which is almost always what a user wants.
