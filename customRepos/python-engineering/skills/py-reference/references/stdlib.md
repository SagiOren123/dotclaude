# The standard library, reach-for-first

Before adding a dependency or hand-rolling a utility, the stdlib usually already has it. These are the
modules the other skills assume you reach for first. Source: the Library Reference
(<https://docs.python.org/3/library/>).

## The everyday set

| Module | Reach for it when | Instead of |
|---|---|---|
| `pathlib` | Any filesystem path work | `os.path` string joins, `open(str)` |
| `dataclasses` | A record of typed fields | a hand-written `__init__`/`__eq__`/`__repr__` |
| `enum` (`Enum`, `StrEnum`, `IntEnum`, `auto`) | A fixed set of named values | bare string/int constants |
| `typing` | Any annotation | — (see [`typing-spec.md`](typing-spec.md)) |
| `contextlib` (`contextmanager`, `suppress`, `ExitStack`) | Writing/composing `with` resources | manual `try/finally` |
| `itertools` (`chain`, `groupby`, `islice`, `batched`) | Iterator plumbing | index arithmetic over lists |
| `functools` (`cache`, `cached_property`, `partial`, `reduce`, `wraps`) | Memoizing, currying, well-behaved decorators | globals, re-computation |
| `collections` (`defaultdict`, `Counter`, `deque`, `namedtuple`) | The right container | a dict you keep guarding for missing keys |
| `collections.abc` (`Iterable`, `Mapping`, `Sequence`, `Callable`) | Typing a parameter you only iterate/index | over-specific `list`/`dict` params |

## The distinctions worth knowing

- **`pathlib.Path` over `os.path`.** `Path("a") / "b" / "c.txt"`, `.read_text()`, `.glob()`, `.exists()`,
  `.suffix`, `.stem`. It is the modern filesystem API; `os.path` is string surgery.
- **`contextlib.suppress(FileNotFoundError)`** reads better than `try/except: pass` and cannot
  accidentally swallow a second statement.
- **`functools.cache`** (3.9+) is the unbounded memoizer; **`functools.cached_property`** memoizes a
  computed attribute for the object's lifetime.
- **`itertools.batched`** (3.12) chunks an iterable — the thing everyone used to write by hand.
- **`collections.abc` for parameter types.** Accept `Iterable[T]`/`Mapping[K, V]` (what you actually
  use), return the concrete `list`/`dict`. Wide in, narrow out.
- **`decimal.Decimal`** for money and any exact base-10 arithmetic — never binary `float`.
- **`datetime`** — prefer timezone-aware datetimes (`datetime.now(UTC)`); a naive datetime is a latent
  bug at the first timezone boundary.

## The `abc` typing habit

Type inputs by the **capability** you use, not the concrete container:

```python
from collections.abc import Iterable, Mapping

def total(items: Iterable[int]) -> int:   # accepts list, tuple, generator, set…
    return sum(items)
```

This is the Python form of "accept the widest input that works, return the most precise type" — a `list`
parameter needlessly rejects a generator that would have worked.
