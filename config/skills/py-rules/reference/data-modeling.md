# Data modeling

## Exhaustive unions

```python
@dataclass(frozen=True, slots=True)
class Loading: ...

@dataclass(frozen=True, slots=True)
class Failed:
    error: str

@dataclass(frozen=True, slots=True)
class Loaded:
    data: bytes

type Request = Loading | Failed | Loaded

def status_line(r: Request) -> str:
    match r:
        case Loading():
            return "loading…"
        case Failed(error=msg):
            return f"failed: {msg}"
        case Loaded(data=payload):
            return f"loaded {len(payload)} bytes"
        case _ as unreachable:
            assert_never(unreachable)   # a new variant without a case is an error here
```

The `is_loading`/`is_error`/`data | None`/`error | None` record it replaces admits `is_loading and is_error`, data alongside an error, and every other contradiction. When the variants must serialize or share a field, give each a `kind: Literal["…"]` tag and `match` on it.

## Dataclass and enum notes

- `functools.cached_property` stores into the instance `__dict__`, so on a `slots=True` class it raises `TypeError` at first access; mypy does not catch it. Drop `slots`, or declare the value as a `field(init=False)` and set it in `__post_init__` (with `object.__setattr__` on a frozen class).
- `kw_only=True` for wide records; `field(default_factory=list)` for a fresh mutable default; `field(compare=False, repr=False)` keeps a cache or secret out of `__eq__` and `__repr__`. `__post_init__` is for cheap internal invariants; external input belongs to pydantic.
- `class Status(Enum): OPEN = "open"` then `status == "open"` is always `False`. `StrEnum` makes members equal their strings: use it deliberately, for serialization or config keys.
- `typing.NamedTuple` for a small immutable positional value; never the untyped `collections.namedtuple` factory.

## Pydantic at the boundary

```python
TaskEvent = Annotated[TaskCreated | TaskCancelled, Field(discriminator="type")]
TaskEvent.model_validate(raw)    # WRONG: AttributeError; an Annotated union is a type expression, not a model

adapter: TypeAdapter[TaskCreated | TaskCancelled] = TypeAdapter(TaskEvent)
event = adapter.validate_python(raw)   # RIGHT (or a RootModel)
```

A `BaseModel` threaded through every internal signature couples the core to the validation library and re-pays validation on trusted data. Validate at the edge (`model_validate`, `model_validate_json`, `TypeAdapter.validate_python`), turn pydantic's single `ValidationError` into the boundary's error (a 4xx, a config error), convert to a stdlib dataclass, and pass that inward. Environment config goes through `pydantic-settings`. A project that must avoid the dependency keeps the same discipline with a hand-written parse function returning a dataclass.
