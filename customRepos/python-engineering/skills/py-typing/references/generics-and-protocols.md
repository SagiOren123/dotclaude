# Generics and protocols

Reusable, precisely-typed abstractions: PEP 695 generic syntax, when the legacy `TypeVar` still earns
its place, structural typing with `Protocol`, and `@overload`. Source: the typing spec, PEP 695, PEP 544,
PEP 612.

## PEP 695 generics (3.12+) — the default

Declare the type parameter inline; no import, no `Generic` base, and the parameter is properly scoped to
the function/class/alias:

```python
def first[T](xs: list[T]) -> T:              # generic function
    return xs[0]

class Box[T]:                                # generic class
    def __init__(self, value: T) -> None:
        self.value = value

type Pair[T] = tuple[T, T]                   # generic type alias
```

**Bounds and constraints** attach in the brackets:

```python
def largest[T: (int, float)](xs: list[T]) -> T: ...   # constrained to int or float
def clone[T: Copyable](x: T) -> T: ...                # bounded: T must be Copyable
```

Variance is **inferred** from usage — you no longer declare `covariant=True`. That is the main reason to
prefer this syntax over the legacy one.

## When the legacy `TypeVar` still applies

```python
from typing import TypeVar
T = TypeVar("T")
```

Use it only to **support a pre-3.12 floor**, or when you need an explicitly-declared variance/default
that the inference doesn't give you. It is not deprecated, but for 3.12+ code the PEP 695 form is the
house style. Don't mix both for the same parameter.

## `Protocol` — depend on shape, not lineage

When a function needs "anything with a `.read()`," type the *capability*, not a concrete class:

```python
from typing import Protocol

class Reader(Protocol):
    def read(self, n: int = -1) -> bytes: ...

def consume(src: Reader) -> bytes:           # accepts files, sockets, BytesIO — anything shaped right
    return src.read()
```

Structural (PEP 544): a type matches a `Protocol` if it has the members, with no explicit inheritance.
Add `@runtime_checkable` if you need `isinstance` against it (it checks member *presence*, not
signatures). Prefer a `Protocol` over an ABC when you don't control the implementers or only need a
narrow slice of behavior.

## `@overload` — different types for different call shapes

When the return type depends on the argument types in a way a single signature can't express:

```python
from typing import overload

@overload
def get(key: str, default: None = None) -> str | None: ...
@overload
def get(key: str, default: str) -> str: ...
def get(key: str, default: str | None = None) -> str | None:   # the one implementation
    ...
```

Only the overload stubs are visible to callers; the implementation signature is not. Reach for overloads
sparingly — often a clearer type (a union return the caller narrows) beats a stack of overloads.

## `ParamSpec` — decorators that preserve a signature

PEP 612. When a decorator must return a callable with the *same* parameters as the one it wraps:

```python
from collections.abc import Callable
from functools import wraps

def logged[**P, R](fn: Callable[P, R]) -> Callable[P, R]:
    @wraps(fn)
    def inner(*args: P.args, **kwargs: P.kwargs) -> R:
        log.info("calling %s", fn.__name__)
        return fn(*args, **kwargs)
    return inner
```

`[**P, R]` is the PEP 695 spelling of a `ParamSpec` plus a return `TypeVar` — the decorated function
keeps its exact signature for callers.
