# Dataclasses, enums, and the container choice

The stdlib record and value types, and which to reach for. Source: `dataclasses`, `enum`, `typing`
(`NamedTuple`, `TypedDict`) in the Library Reference.

## `@dataclass` — the default record

```python
from dataclasses import dataclass, field

@dataclass(frozen=True, slots=True)
class User:
    id: int
    name: str
    roles: tuple[str, ...] = ()          # immutable default; never a mutable [] default
    _cache: dict[str, str] = field(default_factory=dict, compare=False)
```

The options that matter:

- **`frozen=True`** — immutable; assignment raises. Make it the default; mutable state is a decision, not
  a starting point. Frozen instances are hashable, so they work as dict keys and set members.
- **`slots=True`** — no per-instance `__dict__`: less memory, faster attribute access, and typos on
  assignment fail loudly. On by default unless you need dynamic attributes or `functools.cached_property`,
  which stores into `__dict__` and raises `TypeError` at runtime on a slotted class — mypy does not catch it.
- **`kw_only=True`** — force keyword arguments at construction; avoids positional-argument mistakes on
  wide records.
- **`field(default_factory=list)`** — the correct way to default to a fresh mutable; a bare `= []` is
  the shared-mutable bug and `@dataclass` rejects it.
- **`field(compare=False)` / `repr=False`** — exclude a field (a cache, a secret) from `__eq__`/`__repr__`.

**`__post_init__`** runs after the generated `__init__` for validation or derived fields. On a frozen
dataclass, set derived fields via `object.__setattr__`:

```python
@dataclass(frozen=True, slots=True)
class Percentage:
    value: float
    def __post_init__(self) -> None:
        if not 0.0 <= self.value <= 1.0:
            raise ValueError(f"out of range: {self.value}")
```

Heavy validation of *external* input belongs in pydantic at the boundary — see
[`boundary-validation.md`](boundary-validation.md); `__post_init__` is for cheap internal invariants.

## `Enum` — a named, closed value set

```python
from enum import Enum, StrEnum, auto

class Color(Enum):
    RED = auto()
    GREEN = auto()

class LogLevel(StrEnum):       # members ARE strings: LogLevel.INFO == "info"
    INFO = "info"
    ERROR = "error"
```

- **`Enum`** for named constants with identity semantics; `match` narrows over members and the checker
  can prove exhaustiveness.
- **`StrEnum`** (3.11+) when the members must interoperate as strings (serialization, config keys);
  **`IntEnum`** likewise for ints. Use them deliberately — plain `Enum` is stricter (a member is not
  accidentally `== "info"`).
- Prefer an `Enum` over bare string constants once there is behavior, a fixed set to exhaust, or a risk
  of typos. For a purely structural fixed set of flags at a boundary, a `Literal` is lighter ([`narrowing-and-special.md`](narrowing-and-special.md)).

## `NamedTuple` — immutable positional record

```python
from typing import NamedTuple

class Point(NamedTuple):
    x: float
    y: float
```

Immutable, iterable/unpackable, tuple-compatible — good for a small return value or a coordinate. Once
it grows methods or many fields, a frozen dataclass reads better. Do **not** use the old
`collections.namedtuple` factory in typed code; the `typing.NamedTuple` class form carries types.

## The container choice, at a glance

| Use | When |
|---|---|
| `@dataclass(frozen=True, slots=True)` | A record you own — named fields, maybe methods, invariants |
| `NamedTuple` | Small immutable positional value; tuple compatibility helps |
| `Enum`/`StrEnum`/`IntEnum` | A closed set of named values |
| `TypedDict` | A **dict** whose shape you're annotating (you don't own the runtime type — e.g. JSON) |
| pydantic `BaseModel` | Data crossing a **trust boundary** that must be validated |

`TypedDict` annotates a plain dict (no methods, no validation, still a `dict` at runtime); a dataclass is
a real object. Choose `TypedDict` only when the runtime value must stay a dict; otherwise a dataclass.
