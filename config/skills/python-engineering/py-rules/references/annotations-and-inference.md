# Annotations, inference, and the `Any` boundary

What to annotate, what to let the checker infer, and how to keep `Any` from leaking. Source: the typing
spec, PEP 484/526/604, and PEP 649/749 for the 3.14 runtime behavior.

## Annotate the boundary, infer the rest

Annotate the contracts other code binds to; let the checker infer the obvious:

```python
def discount(price: Decimal, rate: float) -> Decimal:   # params + public return: annotate
    factor = Decimal(1) - Decimal(str(rate))            # local: inferred, no annotation
    return price * factor
```

- **Always annotate:** function parameters, public/exported return types, module-level and exported
  values, and any attribute the checker can't infer.
- **Let it infer:** locals you immediately assign, obvious return types of tiny private helpers. An
  annotation that restates what inference already gives is noise you must keep in sync by hand.
- Under `mypy --strict` a public function with no annotations is an error (`disallow_untyped_defs`) — so
  "annotate the boundary" is enforced, not just advised.

## `X | None`, spelled

An optional is part of the type, not an implicit consequence of a default:

```python
def find(users: list[User], name: str) -> User | None:   # says it can miss
    ...

def connect(timeout: float | None = None) -> Conn:        # None is a real, typed value
    ...
```

Prefer `X | None` over `Optional[X]` (PEP 604). A parameter with a `None` default **must** include
`| None` in its type — the default does not add it, and a strict checker will hold you to using the
value as possibly-`None`.

## `Any` vs `object` — the boundary decision

At an untyped edge (JSON, a `*args` sink, an untyped third-party return), you have two tops:

- **`Any`** — assignable to and from everything, and it *silences* checking on every value derived from
  it. One `Any` return untypes all its callers. This is the leak.
- **`object`** — the honest top: everything is an `object`, but the checker forbids attribute/most
  operations until you **narrow**. It keeps the type system engaged.

```python
import json

def load(raw: str) -> dict[str, object]:      # not dict[str, Any]
    data = json.loads(raw)                     # json.loads returns Any…
    if not isinstance(data, dict):             # …so narrow immediately
        raise ValueError("expected an object")
    return data                                # dict[str, object]: callers must narrow values
```

An explicit `Any` is sometimes unavoidable (a genuinely dynamic API) — when it is, annotate it *and*
comment why, so it is a decision, not an accident. Never let `Any` be the silent default.

A callback whose return you ignore is `Callable[..., object]`: `Callable[..., None]` rejects a callback
that returns a value.

## Return types earn their keep

Annotating the return type of a public function is the highest-value annotation: it is the contract, it
catches a wrong `return`, and it stops inference from widening to `Any`. Annotate `-> None` explicitly on
functions that return nothing — it documents intent and lets the checker flag an accidental value.

## Deferred annotations (3.14) — forward refs just work

With PEP 649/749 (default in 3.14), annotations are evaluated lazily, so a forward reference needs no
quotes:

```python
def build() -> Widget:        # Widget defined later in the module — fine on 3.14, no quotes
    ...

class Widget: ...
```

**Do not add `from __future__ import annotations` on 3.14+** — it switches annotations back to *strings*
and changes what `__annotations__` and `annotationlib.get_annotations` return at runtime (relevant for
dataclasses, pydantic, and any framework that reads annotations raw; `typing.get_type_hints` still
resolves the strings). On a 3.12/3.13 floor, either quote the forward ref
or use the `__future__` import.
