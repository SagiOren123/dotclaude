# Resources, iteration, and control flow

Holding resources correctly, iterating lazily, and dispatching on structure. Sources: `contextlib`,
`itertools`, `functools` in the Library Reference; PEP 343 (`with`); PEP 634–636 (`match`).

## A context manager for every resource

`with` guarantees cleanup on every exit path — normal, exception, or early return. Never a manual
`open()`/`close()` pair.

```python
with open(path, encoding="utf-8") as f:      # closed even if parse() raises
    data = parse(f.read())
```

**Compose several** with `ExitStack` instead of nesting `with` blocks:

```python
from contextlib import ExitStack

with ExitStack() as stack:
    files = [stack.enter_context(open(p, encoding="utf-8")) for p in paths]
    ...                                       # all closed on exit
```

**Write your own** with `@contextmanager` when you own the setup/teardown:

```python
from contextlib import contextmanager

@contextmanager
def timed(label: str):
    start = time.perf_counter()
    try:
        yield
    finally:
        log.info("%s took %.3fs", label, time.perf_counter() - start)
```

`contextlib.suppress(FileNotFoundError)` is the honest way to say "ignore this one exception" — clearer
than `try/except: pass` and it cannot accidentally swallow a following statement.

## Iterators and generators

A **generator function** (`yield`) produces values lazily — constant memory over an arbitrarily large
stream, and it composes:

```python
def read_records(path: Path) -> Iterator[Record]:
    with path.open(encoding="utf-8") as f:
        for line in f:                        # the file is streamed, not slurped
            yield parse(line)
```

Type generators you only iterate as `Iterator[T]` (or `Iterable[T]`); reserve `Generator[Y, S, R]` for
when `send`/return values matter. Reach for `itertools` before writing plumbing by hand — `chain`,
`islice`, `groupby`, `batched` (3.12), `takewhile`.

## `match` for structural dispatch

When you are branching on the *shape* of data — a variant type, a parsed command, a JSON node — `match`
reads better than an `isinstance` ladder and the checker can prove exhaustiveness:

```python
match event:
    case Click(x=x, y=y):
        handle_click(x, y)
    case Key(code=code):
        handle_key(code)
    case _:
        raise ValueError(f"unhandled event: {event!r}")
```

Capture patterns bind (`x=x`), class patterns match type + attributes, and mapping/sequence patterns
destructure `dict`/`list`. For a closed set of variants, pair `match` with the modeling in
`py-data-modeling` so a new variant that isn't handled fails the type check.

## `functools` you should know

- `@cache` — unbounded memoization of a pure function.
- `@cached_property` — memoize a computed attribute for the instance's lifetime.
- `partial(fn, arg)` — pre-bind arguments instead of writing a trivial wrapper lambda.
- `@wraps` — on any decorator, so the wrapped function keeps its name/docstring/annotations.
