# Builder / schema DSL typing (Python)

When you author a mini-Zod-style codec, validator, or builder, the **point** is a precise success
type under `mypy --strict`. Runtime validation alone is not enough.

## The shape

`Path`, `ErrorCode`, `ValidationError`, `Ok[T]`, `Err`, and `Result[T]` come from
[`../templates/result.py`](../templates/result.py); copy it. The schema base on top:

```python
from abc import ABC, abstractmethod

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
class as an argument, so `T` binds from it:

```python
from collections.abc import Mapping

class ObjectSchema[T](Schema[T]):
    def __init__(self, output: type[T], shape: Mapping[str, Schema[object]]) -> None: ...

def object_schema[T](output: type[T], shape: Mapping[str, Schema[object]]) -> Schema[T]:
    return ObjectSchema(output, shape)

# call site — precise success type, Schema[UserProfile]:
user = object_schema(UserProfile, {
    "id": brand(string(), UserIdBrand),
    "email": string().min(3),
})
```

Not `object_schema[UserProfile]({...})`: only a generic class can be subscripted. On a function,
mypy reports "Type application is only supported for generic classes" and the call raises
`TypeError` at runtime.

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

A branded field is `Schema[Branded[str, UserIdBrand]]`, which is not assignable to
`Schema[Branded[str, OrderIdBrand]]`. `Branded[T, B]` and `NewType` are defined in
[`generics-and-protocols.md`](generics-and-protocols.md); prove separation as in
[`type-check-as-test.md`](type-check-as-test.md).

## Module split

Split into `errors` / `result` / `schema` (ABC) / `primitives` / `objects` / `combinators` — by
family, so no one module keeps every combinator. See [`naming-and-structure.md`](naming-and-structure.md).
