# py-typing Anti-Patterns

Each type-checks under a lax config and passes a casual review. Each is a hole a strict checker would
have closed if the type were written honestly.

## `Any` at the boundary, silently untyping everything downstream

```python
def load_user() -> Any:                 # ← the leak
    return requests.get("/api/user").json()

user = load_user()
user.emial                              # no error — Any disabled the check
```

`-> Any` makes every consumer of `user` unchecked. Return the real type, or `dict[str, object]` and
narrow. `mypy --strict`'s `warn_return_any` flags the source; the honest fix is to not produce the `Any`.

## Optional left implicit by a `None` default

```python
def greet(name: str = None) -> str:     # ← type says str, default says otherwise
    return f"hi {name}"
```

The type is a lie — `name` can be `None`. Spell it: `name: str | None = None`, then handle the `None`.
A strict checker rejects the incompatible default; a lax one ships the bug.

## Truthiness "narrowing" that a strict checker rejects

```python
def initial(name: str | None) -> str:
    if name:                            # narrows away None AND "" — but the type is still str|None to some ops
        return name[0]
    return "?"
```

`if name:` conflates `None` with the empty string. Narrow on the thing you mean: `if name is not None
and name:` or `if name:` only when empty and `None` are genuinely the same case. Be explicit about which.

## `cast` used to silence a real mismatch

```python
data = cast(list[int], response.json())   # ← no check; crashes at runtime if it's not
```

`cast` has zero runtime effect — if `response.json()` is a dict, this explodes later, far from here.
Narrow (`isinstance`) or validate (pydantic at the boundary). Reserve `cast` for types the checker
genuinely can't follow, with a comment saying why it's safe.

## `# type: ignore` with no code and no reason

```python
result = legacy_call()  # type: ignore
```

A bare `type: ignore` suppresses *every* error on the line forever, including new ones a refactor
introduces. Use `# type: ignore[assignment]` with the specific error code and a reason — and with
`--strict`'s `warn_unused_ignores`, it self-cleans when the underlying error disappears.

## `typing.List` / `typing.Dict` instead of builtins

```python
from typing import List, Dict
def f(xs: List[int]) -> Dict[str, int]: ...   # ← deprecated aliases
```

PEP 585 made the builtins subscriptable years ago: `list[int]`, `dict[str, int]`. The `typing` aliases
are legacy noise (`ruff` rule `UP` flags them).

## A generic that quietly collapsed to `Any`

```python
def first[T](xs: list[T]) -> T: ...
x = first([])          # ← T is unconstrained here; x may infer as Any-ish
x.anything()           # no error
```

An unconstrained generic over an empty/untyped input can infer a top type and stop checking. Assert what
you expect (`assert_type`), or constrain the parameter — a green check over an accidental `Any` tests
nothing (see py-testing).

## `Any`-typed `**kwargs` swallowing the contract

```python
def configure(**kwargs: Any) -> None:   # ← every keyword is unchecked
    ...
```

`**kwargs: Any` opts the whole call surface out of checking. Prefer explicit keyword parameters, a
`TypedDict` via `Unpack`, or at least `**kwargs: object` so the body must narrow before use.
