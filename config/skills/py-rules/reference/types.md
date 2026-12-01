# Types

## Any vs object

`Any` is assignable to and from everything and silences checking on every value derived from it; `object` accepts everything and allows nothing until you narrow.

```python
def load_user() -> Any:                    # the leak
    return requests.get("/api/user").json()

load_user().emial                          # no error

def load(raw: str) -> dict[str, object]:   # the honest top
    data = json.loads(raw)                 # json.loads returns Any…
    if not isinstance(data, dict):         # …so narrow immediately
        raise ValueError("expected an object")
    return data                            # callers must narrow each value
```

`mypy --strict` leaves `disallow_any_explicit` off, so an explicit `-> Any` passes it; the template turns it on. The fix is to declare the precise type, or `object` (`dict[str, object]`) and narrow, as `load` does above. `warn_return_any` (in strict) flags returning an `Any` from any function not declared `-> Any` or `-> object`, a generic `-> T` included. `**kwargs: Any` opts the whole call surface out: prefer explicit keywords, a `TypedDict` via `Unpack`, or `**kwargs: object`.

## Read-only parameters

```python
def total(invoices: list[Invoice]) -> Decimal: ...
paid: list[PaidInvoice] = load_paid()      # PaidInvoice subclasses Invoice
total(paid)                                # error: list is invariant
```

`total` could append a plain `Invoice` to your list of `PaidInvoice`, so the checker is right. Type the read-only parameter `Sequence[Invoice]`, or `Iterable[Invoice]` if you only iterate, and both pass. The same invariance rejects `def f(v: list[object]) -> TypeIs[list[str]]`: a `TypeIs` type must be a subtype of the parameter type. Narrow that case with `TypeGuard[list[str]]`, or take `Sequence[object]` and return `TypeIs[Sequence[str]]`.

## Generics and narrowing notes

- PEP 695 generics (`def first[T](xs: Sequence[T]) -> T`, `class Box[T]`, `type Pair[T] = tuple[T, T]`) infer variance from usage; there is no `covariant=True` to declare. A default is `class Box[T = int]` (PEP 696). `[**P, R]` declares a `ParamSpec` for a signature-preserving decorator. ruff `UP040`/`UP046`/`UP047` reject the old `TypeAlias`/`TypeVar`/`Generic` spellings.
- `TypeIs` (PEP 742) narrows both branches, so it must return `True` for every value of the narrowed type and `False` for every other. A partial check (`isinstance(x, int) and x > 0`) narrows the `False` branch wrongly, and no checker warns. `TypeGuard` leaves the `False` branch un-narrowed.
- `assert x is not None` narrows for the checker only: `python -O` strips it. When the code relies on the check, `if x is None: raise …`.
- A generic phantom brand, for when the brand must be a type parameter (`Schema[Branded[str, UserIdBrand]]`): `@dataclass(frozen=True, slots=True) class Branded[T, B]: value: T`, with one empty class per brand. `NewType` covers plain IDs.
