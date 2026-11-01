# The type check is part of the suite

Python has no runtime "assert this type equals that" matcher that carries real weight — instead, the
**type checker runs in CI as a test**, and `typing.assert_type` pins specific types inside checked code.
A `mypy --strict` failure is a failed test, exactly like a red `pytest`. Source: the typing spec,
`typing.assert_type`.

## `mypy` (or pyright) in CI, next to pytest

```yaml
# the test job runs both — a type regression fails the build
- run: uv run mypy --strict src tests
  # include tests — assert_type pins live there; src-only is a false green
- run: uv run pytest
```

For the code whose *output is a type* — a generic, a `Protocol`, a derived/overloaded return — a runtime
test tells you almost nothing; the contract is the type, and the checker is what verifies it. Running the
checker is therefore not a lint step you can skip: it is coverage of a layer `pytest` cannot reach.

## `assert_type` — pin a public type

`assert_type(expr, T)` is a no-op at runtime but **fails the type check** if `expr`'s static type is not
exactly `T`. Put it in a test (or a `checked` module) to lock a public contract:

```python
from typing import assert_type

def test_parse_id_return_type() -> None:
    assert_type(parse_id("user_1"), str)          # red under mypy if it ever becomes str | None, Any, …

def test_first_is_generic() -> None:
    assert_type(first([1, 2, 3]), int)            # the generic resolves to the element type
```

`reveal_type(expr)` is the debugging companion — `mypy` prints the inferred type — but it is checker-only
output; remove it before committing.

Sanity-check a new pin once: change the asserted type and confirm `mypy` goes red.

## The `Any` trap — where `assert_type` is the catch

`Any` is assignable to and from everything, so it slips silently through assignment, calls, and
attribute access. `assert_type` compares exact types and does **not** accept `Any`:

```python
result: User = load_untyped()     # passes — load_untyped() returns Any; nothing was checked
assert_type(load_untyped(), User) # fails: Expression is of type "Any", not "User"
```

Wherever `Any` could leak — an untyped dependency, a `json.loads` — pin the public type with
`assert_type` so the leak fails the suite. `--strict`'s `warn_return_any` also flags a function declared
to return a concrete type that returns an `Any`. A green type check over `Any` values is false confidence
— it is the first thing to suspect when "the types pass but are clearly wrong."

## Testing that a misuse is *rejected*

Half of a type's contract is what it forbids. To assert that a wrong call is a type error, keep a checked
example and confirm the checker rejects it — a small `# type: ignore[arg-type]` line documents the
expected rejection, and `--strict`'s `warn_unused_ignores` turns red if the misuse ever stops being an
error:

```python
parse_id(42)  # type: ignore[arg-type]   # a number is not a valid id — mypy must reject this
```

If a refactor widens the parameter so `42` becomes legal, the now-unnecessary ignore fails the check —
the test doing its job.

## Brands — prove `UserId` ≠ `OrderId`

With `Branded[T, B]` from [`generics-and-protocols.md`](generics-and-protocols.md):

```python
def take_order(o: Branded[str, OrderIdBrand]) -> None: ...

def _brand_must_not_mix(u: Branded[str, UserIdBrand]) -> None:
    take_order(u)  # type: ignore[arg-type]  # UserId is not OrderId — must stay an error
```

`warn_unused_ignores` fails if the brands ever collapse to the same type. Pair with `assert_type` on
the happy path.
