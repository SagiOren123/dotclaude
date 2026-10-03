# py-data-modeling Anti-Patterns

Each looks like a reasonable model and passes a casual review. Each lets a bad state exist or pushes
validation to the wrong place.

## Boolean/optional soup instead of a union

```python
@dataclass
class Job:
    running: bool
    finished: bool
    result: str | None
    error: str | None
```

Admits `running and finished`, a `result` while `error` is set, and every other contradiction. Model the
states as a union (`Running | Finished | Errored`) so the impossible combinations can't be constructed.
See [`references/illegal-states.md`](references/illegal-states.md).

## Mutable default on a dataclass field

```python
@dataclass
class Cart:
    items: list[str] = []      # ← dataclass raises, and the intent (shared list) is a bug anyway
```

A mutable default is the shared-state trap; `@dataclass` rejects a bare `[]`. Use
`field(default_factory=list)`.

## A dict passed around as an ad-hoc record

```python
def price(order: dict) -> Decimal:     # ← what keys? what types? nobody knows
    return order["qty"] * order["unit"]
```

An untyped `dict` is a record with no contract — a typo'd key is a `KeyError` at runtime and the checker
can't help. Use a dataclass (you own it) or a `TypedDict` (you're annotating a dict you don't own).

## Mutable-by-default model

```python
@dataclass                     # ← not frozen: anyone can mutate it anywhere
class User:
    id: int
    email: str
```

A shared mutable record invites spooky-action-at-a-distance bugs and can't be a dict key. Default to
`frozen=True, slots=True`; drop `frozen` only when in-place mutation is a deliberate, justified need.

## pydantic everywhere, including the core

```python
class User(BaseModel): ...          # used as the internal type in every function signature
def charge(user: User) -> None: ... # ← validation cost + library coupling on already-valid data
```

pydantic belongs at the **boundary**. Threading a `BaseModel` through internal code couples the core to
the validation library and re-pays validation cost on trusted data. Validate at the edge, convert to a
stdlib dataclass, pass that inward.

## Calling `.model_validate` on an `Annotated` / bare union alias

```python
TaskEvent = Annotated[Created | Cancelled, Field(discriminator="type")]
TaskEvent.model_validate(raw)   # ← AttributeError: union/Annotated has no model_validate
```

Discriminated unions are parsed with **`TypeAdapter(TaskEvent).validate_python(raw)`** (or a
`RootModel`). See [`references/boundary-validation.md`](references/boundary-validation.md).

## Validating trusted internal data over and over

```python
def step2(u: User) -> None:
    assert u.email and "@" in u.email    # ← already validated at the boundary
```

Re-checking data your own boundary already validated is noise that hides where validation actually
happens. Validate once, at the edge; trust the type afterward.

## `Enum` compared to raw values by accident

```python
class Status(Enum):
    OPEN = "open"

if status == "open":           # ← Status.OPEN != "open" for a plain Enum; always False
    ...
```

A plain `Enum` member is not equal to its value. Compare against the member (`status is Status.OPEN`), or
use `StrEnum` if you genuinely need string interop — deliberately, not by accident.
