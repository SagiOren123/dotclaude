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
from collections.abc import Iterator
from contextlib import contextmanager

@contextmanager
def timed(label: str) -> Iterator[None]:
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

## Async: the same idioms, `async`-flavored

When the code is `async`, the resource and iteration idioms carry over with their async spellings:

- **`async with`** for an async resource (a connection pool, an `httpx.AsyncClient`); write one with
  `contextlib.asynccontextmanager`.
- **`async for`** over an async iterator; an `async def` with `yield` is an async generator.
- **Type them from `collections.abc`** — `Awaitable[T]`, `Coroutine`, `AsyncIterator[T]`. An `async def`
  returns a coroutine, so annotate its **result** (`async def load() -> User`), not the coroutine
  wrapper.
- **Never block the event loop.** A synchronous `time.sleep`, a blocking file/DB call, or CPU-bound work
  inside a coroutine stalls *every* task — use the async equivalent (`asyncio.sleep`, an async driver) or
  offload with `asyncio.to_thread`.
- **Structure concurrency with `asyncio.TaskGroup`** (3.11+), not bare `create_task` — it awaits and
  cancels its children as a unit, so a failure can't orphan a running task.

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
[`illegal-states.md`](illegal-states.md) so a new variant that isn't handled fails the type check.

## `functools` you should know

- `@cache` — unbounded memoization of a pure function.
- `@cached_property` — memoize a computed attribute for the instance's lifetime. Not on a `slots=True`
  class ([`dataclasses-and-enums.md`](dataclasses-and-enums.md)).
- `partial(fn, arg)` — pre-bind arguments instead of writing a trivial wrapper lambda.
- `@wraps` — on any decorator, so the wrapped function keeps its name/docstring/annotations.
- A **closure** (a nested function capturing an enclosing variable) is the lightweight alternative to a
  one-method class or a `partial`. Reach for `nonlocal` only when the closure must *rebind* what it
  captured, not merely read it — a stray `nonlocal` is usually a sign the state wants to be an object.
