# Narrowing and the special-form types

How a wide type becomes a usable narrow one, and the constructs — `Literal`, `TypedDict`, `Final`,
`cast` — that express precise shapes. Source: the typing spec, PEP 647/742 (`TypeGuard`/`TypeIs`).

## Narrowing — the correct alternative to `cast`

The checker refines a type along control flow. Every form below is a check you *keep*; a `cast` is a
check you *skip*.

```python
def describe(x: int | str | None) -> str:
    if x is None:                    # x: int | str  in the rest
        return "missing"
    if isinstance(x, int):           # x: int  here
        return f"n={x}"
    return x.upper()                 # x: str  here — narrowed by elimination
```

Forms the checker understands: `is None`/`is not None`, `isinstance(...)`, `type(x) is C`, a `Literal`
comparison, `in` against a container, an `assert` (for the checker only: `python -O` strips it, so write
`if x is None: raise …` when the code relies on the check), and a `match` on a discriminant. Structural
pattern matching narrows cleanly:

```python
match node:
    case {"kind": "leaf", "value": int() as v}:   # narrows the dict shape and v: int
        return v
    case {"kind": "branch", "children": list() as kids}:
        return sum(walk(c) for c in kids)
```

## `TypeIs` / `TypeGuard` — narrowing you factor out

When the narrowing logic is reusable, write a narrowing function. Prefer **`TypeIs`** (PEP 742, 3.13) —
it narrows in *both* the `True` and `False` branches, matching intuition:

```python
from typing import TypeIs

def is_str(v: object) -> TypeIs[str]:
    return isinstance(v, str)

def show(x: int | str) -> None:
    if is_str(x):
        ...         # x: str
    else:
        ...         # x: int  (TypeIs narrows here too; TypeGuard would leave int | str)
```

The `TypeIs` type must be a subtype of the parameter type: `list[object] -> TypeIs[list[str]]` is
rejected because `list` is invariant; take `Sequence[object]` instead. Use `TypeGuard` for that
non-subtype case, or where the negative branch shouldn't narrow.

## `Literal` — the type-level fixed set

```python
from typing import Literal

Mode = Literal["r", "w", "a"]

def open_file(path: Path, mode: Mode) -> IO[str]: ...   # only the three strings type-check
```

A `Literal` catches a typo'd mode at check time and narrows in `match`/comparison. For a named set with
behavior, prefer an `Enum` ([`dataclasses-and-enums.md`](dataclasses-and-enums.md)); for a closed set of
bare string flags at a boundary, `Literal` is lighter.

## `TypedDict` — a dict with a known shape

For dict-shaped records (a JSON body, a config blob) where you want key→type checking without changing
the runtime type:

```python
from typing import TypedDict, NotRequired

class UserRow(TypedDict):
    id: int
    name: str
    email: NotRequired[str]        # key may be absent

def render(u: UserRow) -> str:
    return f"{u['name']} (#{u['id']})"
```

`Required`/`NotRequired` mark per-key optionality; `total=False` flips the default. A `TypedDict` is
still a plain `dict` at runtime — for validation and methods, reach for a dataclass or pydantic model
instead ([`dataclasses-and-enums.md`](dataclasses-and-enums.md)).

## `Final` — a name that must not be rebound

```python
from typing import Final

MAX_RETRIES: Final = 3            # reassignment is a type error
```

Marks constants and never-reassigned attributes; the checker enforces it (no runtime immutability — for
that, a frozen dataclass).

## `cast` — the commented escape hatch

`cast(T, x)` asserts a type to the checker with **no** runtime effect and no verification. It is the
Python `as` — reach for it last, after narrowing is genuinely impossible (e.g. a value the checker can't
follow across a dynamic boundary), and comment *why* you know the type:

```python
from typing import cast
row = cast(UserRow, raw)   # validated by schema_check(raw) above; checker can't see through it
```

Never `cast` to paper over a real mismatch — that just moves the crash to runtime.
