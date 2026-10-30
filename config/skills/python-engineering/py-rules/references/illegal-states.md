# Making illegal states unrepresentable

The most valuable modeling move: choose types so a contradictory state cannot be constructed at all, then
let `match` force you to handle every valid one. Source: applied ADT modeling; `match` per PEP 634–636;
`typing.assert_never`.

## The problem: a bag of optionals that can contradict

```python
@dataclass
class Request:
    is_loading: bool
    is_error: bool
    error_message: str | None
    data: bytes | None
```

This admits nonsense: `is_loading and is_error`, `data` present while `is_error`, an `error_message` with
no error. Every consumer must defensively re-check combinations the type should have forbidden. The
booleans and optionals encode a state machine the type doesn't enforce.

## The fix: a union of variants

Give each valid state its own type; the union is the only thing that can exist:

```python
from dataclasses import dataclass

@dataclass(frozen=True, slots=True)
class Loading: ...

@dataclass(frozen=True, slots=True)
class Failed:
    error: str

@dataclass(frozen=True, slots=True)
class Loaded:
    data: bytes

Request = Loading | Failed | Loaded
```

Now `Loaded` *always* has `data`, `Failed` *always* has an `error`, and there is no way to be both. The
impossible states are gone — not guarded against, but unconstructable.

## Exhaustive `match` with `assert_never`

Handle the union with `match`, and let the checker prove you covered every case:

```python
from typing import assert_never

def status_line(r: Request) -> str:
    match r:
        case Loading():
            return "loading…"
        case Failed(error=msg):
            return f"failed: {msg}"
        case Loaded(data=payload):
            return f"loaded {len(payload)} bytes"
        case _ as unreachable:
            assert_never(unreachable)     # if a new variant is added, mypy errors HERE
```

`assert_never` accepts a value of type `Never`. As long as every variant is handled, the `_` case is
unreachable and the argument narrows to `Never`. Add a fourth variant to the union without a `case`, and
`mypy --strict` reports the `assert_never` call as an error — the type system nagging you to handle it.
This is the Python equivalent of TypeScript's `never`-exhaustiveness check.

## Discriminated variants when you need a tag

If the variants must serialize or share a common field, add an explicit discriminant (a `Literal` or
`Enum` tag) and `match` on it:

```python
import math
from dataclasses import dataclass
from typing import Literal, assert_never

@dataclass(frozen=True, slots=True)
class Circle:
    kind: Literal["circle"]
    radius: float

@dataclass(frozen=True, slots=True)
class Square:
    kind: Literal["square"]
    side: float

Shape = Circle | Square

def area(s: Shape) -> float:
    match s.kind:
        case "circle":
            return math.pi * s.radius**2
        case "square":
            return s.side**2
        case _ as unreachable:
            assert_never(unreachable)
```

The `Literal` tag makes the union self-describing (useful at a serialization boundary) and still drives
exhaustiveness.

## The rule of thumb

Two booleans that can never both be true are one union. An optional field that is only present in some
states is a signal the states should be separate types. Reach for the union whenever the combinations
are not *all* valid — the payoff is every downstream consumer stops re-checking what the type now
guarantees.
