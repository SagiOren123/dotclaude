# Builder / schema DSL typing (Python)

When you author a mini-Zod-style codec, validator, or builder, the **point** is a precise success
type under `mypy --strict`. Runtime validation alone is not enough.

## The shape

```python
from abc import ABC, abstractmethod
from collections.abc import Mapping, Sequence
from dataclasses import dataclass
from typing import Literal

type PathSegment = str | int
type Path = Sequence[PathSegment]
type ErrorCode = Literal[
    "invalid_type",
    "too_small",
    "too_big",
    "invalid_literal",
    "unrecognized_keys",
    "invalid_union",
    "custom",
]
```

Prefer the shared Result helpers in [`../templates/result.py`](../templates/result.py). Inline sketch:

```python
@dataclass(frozen=True, slots=True)
class ValidationError:
    path: Path
    code: ErrorCode
    message: str

@dataclass(frozen=True, slots=True)
class Ok[T]:
    value: T

@dataclass(frozen=True, slots=True)
class Err:
    errors: tuple[ValidationError, ...]

type Result[T] = Ok[T] | Err

class Schema[T](ABC):
    @abstractmethod
    def parse_at(self, raw: object, path: Path) -> Result[T]: ...

def parse[T](schema: Schema[T], raw: object) -> Result[T]:
    return schema.parse_at(raw, [])
```

`T` **is** Infer. There is no separate `Infer` alias in Python — document that and pin with
`assert_type` in tests.

## Objects — explicit output type, not `dict[str, object]`

Python cannot map a runtime `{field: Schema}` dict into a TypedDict automatically. Take the output
type as a type argument:

```python
class ObjectSchema[T](Schema[T]):
    def __init__(self, shape: Mapping[str, Schema[object]]) -> None: ...

def object_schema[T](shape: Mapping[str, Schema[object]]) -> Schema[T]:
    return ObjectSchema[T](shape)

# call site — precise success type:
user = object_schema[UserProfile]({
    "id": brand(string(), UserIdBrand),
    "email": string().min(3),
})
```

**Forbidden as the public API:**

```python
def object_(shape: ...) -> Schema[dict[str, object]]: ...  # ← Infer is dead
def object_(shape: ...) -> Schema[dict[str, Any]]: ...     # ← worse
```

`Schema[object]` (or a private erased wrapper) is fine **inside** the shape map so heterogeneous
fields type-check. The **exported** parse result must stay `Schema[T]` / `Result[T]`.

After field schemas succeed, a single commented `cast(T, out)` at assembly is acceptable — the
runtime already validated keys. Do not publish `Any` from `parse`.

## Brands

```python
@dataclass(frozen=True, slots=True)
class Branded[T, B]:
    value: T

class UserIdBrand: ...
class OrderIdBrand: ...
# Schema[Branded[str, UserIdBrand]] is not assignable to Schema[Branded[str, OrderIdBrand]]
```

Or `NewType` for simple IDs. Prove separation in tests (misuse + `# type: ignore[arg-type]` with
`warn_unused_ignores`). See py-testing.

## Module split

Split into `errors` / `result` / `schema` (ABC) / `primitives` / `objects` / `combinators` — by
family, so no one module keeps every combinator. See py-idioms naming-and-structure.
