# py-rules reference

The reasons and worked cases behind each SKILL.md section, under the same headings. SKILL.md states the rules; this file adds the finer points (dataclass options, `NamedTuple`, `**kwargs`, pydantic-settings, import placement). Read the whole Typed libraries section before authoring one.

## Baseline

### Deferred annotations

PEP 649/749 (default in 3.14) evaluate annotations lazily, so `def build() -> Widget:` works with `Widget` defined later in the module, unquoted. `from __future__ import annotations` switches annotations back to *strings*: it changes what `__annotations__` and `annotationlib.get_annotations` return at runtime, which dataclasses, pydantic, and any framework reading annotations raw can see (`typing.get_type_hints` still resolves the strings).

## Types

### Any vs object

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

### Read-only parameters

```python
def total(invoices: list[Invoice]) -> Decimal: ...
paid: list[PaidInvoice] = load_paid()      # PaidInvoice subclasses Invoice
total(paid)                                # error: list is invariant
```

`total` could append a plain `Invoice` to your list of `PaidInvoice`, so the checker is right. Type the read-only parameter `Sequence[Invoice]`, or `Iterable[Invoice]` if you only iterate, and both pass. The same invariance rejects `def f(v: list[object]) -> TypeIs[list[str]]`: a `TypeIs` type must be a subtype of the parameter type. Narrow that case with `TypeGuard[list[str]]`, or take `Sequence[object]` and return `TypeIs[Sequence[str]]`.

### Generics and narrowing notes

- PEP 695 generics (`def first[T](xs: Sequence[T]) -> T`, `class Box[T]`, `type Pair[T] = tuple[T, T]`) infer variance from usage; there is no `covariant=True` to declare. A default is `class Box[T = int]` (PEP 696). `[**P, R]` declares a `ParamSpec` for a signature-preserving decorator. ruff `UP040`/`UP046`/`UP047` reject the old `TypeAlias`/`TypeVar`/`Generic` spellings.
- `TypeIs` (PEP 742) narrows both branches, so it must return `True` for every value of the narrowed type and `False` for every other. A partial check (`isinstance(x, int) and x > 0`) narrows the `False` branch wrongly, and no checker warns. `TypeGuard` leaves the `False` branch un-narrowed.
- `assert x is not None` narrows for the checker only: `python -O` strips it. When the code relies on the check, `if x is None: raise …`.
- A generic phantom brand, for when the brand must be a type parameter (`Schema[Branded[str, UserIdBrand]]`): `@dataclass(frozen=True, slots=True) class Branded[T, B]: value: T`, with one empty class per brand. `NewType` covers plain IDs.

## Data modeling

### Exhaustive unions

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

### Dataclass and enum notes

- `functools.cached_property` stores into the instance `__dict__`, so on a `slots=True` class it raises `TypeError` at first access; mypy does not catch it. Drop `slots`, or declare the value as a `field(init=False)` and set it in `__post_init__` (with `object.__setattr__` on a frozen class).
- `kw_only=True` for wide records; `field(default_factory=list)` for a fresh mutable default; `field(compare=False, repr=False)` keeps a cache or secret out of `__eq__` and `__repr__`. `__post_init__` is for cheap internal invariants; external input belongs to pydantic.
- `class Status(Enum): OPEN = "open"` then `status == "open"` is always `False`. `StrEnum` makes members equal their strings: use it deliberately, for serialization or config keys.
- `typing.NamedTuple` for a small immutable positional value; never the untyped `collections.namedtuple` factory.

### Pydantic at the boundary

```python
TaskEvent = Annotated[TaskCreated | TaskCancelled, Field(discriminator="type")]
TaskEvent.model_validate(raw)    # WRONG: AttributeError; an Annotated union is a type expression, not a model

adapter: TypeAdapter[TaskCreated | TaskCancelled] = TypeAdapter(TaskEvent)
event = adapter.validate_python(raw)   # RIGHT (or a RootModel)
```

A `BaseModel` threaded through every internal signature couples the core to the validation library and re-pays validation on trusted data. Validate at the edge (`model_validate`, `model_validate_json`, `TypeAdapter.validate_python`), turn pydantic's single `ValidationError` into the boundary's error (a 4xx, a config error), convert to a stdlib dataclass, and pass that inward. Environment config goes through `pydantic-settings`. A project that must avoid the dependency keeps the same discipline with a hand-written parse function returning a dataclass.

## Code

- **Truthiness.** `if not count: return "none"` sends a legitimate `0` down the `None` branch. `if not items:` is fine where empty is the case you mean.
- **t-strings** (PEP 750) return a `Template` holding the static and interpolated parts separately, so a library can escape the interpolations; an f-string has already built the unsafe string. Without a t-string-aware API, use the driver's parameters: `execute("… WHERE id = ?", (user_id,))`.
- **Import time.** Import-time side effects make import order load-bearing and slow every test that touches the module. A function-local import is for breaking a cycle or deferring a heavy optional dependency, not the default.

## Tooling

- `uv init` scaffolds the `src` layout with a `[build-system]` (current uv makes `--package` the default); `--no-package` gives the flat layout these rules avoid. `uv sync --locked` fails when `uv.lock` is out of date with `pyproject.toml`; `--frozen` skips that check. `uvx <tool>` runs a tool in a throwaway env, without adding it to the project.
- A flat layout passes tests against files sitting in the working directory that would be missing once packaged (an `__init__`, data files, entry points).
- Before a release, import the built wheel outside the project: `uv build && uv run --isolated --no-project --with dist/<pkg>-<ver>-py3-none-any.whl python -c 'import <pkg>'`. Audit the locked dependencies: `uv export --format requirements.txt --no-hashes --no-emit-project -o "$tmp/req.txt" && uvx pip-audit -r "$tmp/req.txt"` exits 1 on a known vulnerability. pip-audit does not read `uv.lock`, hence the export.
- pyright (powers Pylance) and pyrefly are fast and serve the editor over LSP; `basedpyright` is a stricter pyright fork. A healthy split is one of them in the editor and `mypy --strict` in CI. pyright strict is `[tool.pyright] typeCheckingMode = "strict"` with `pythonVersion = "3.14"`.
- pyrefly strict is `[tool.pyrefly] preset = "strict"`, as in the template. `pyrefly init` migrates `[tool.mypy]` but writes `preset = "legacy"` plus an `[errors]` table; replace both with `strict`. pyrefly finds the project `.venv` itself; with none it silently resolves imports from the system interpreter's site-packages, so `uv sync` first.

## Typed libraries

When you author a codec, validator, or builder, the point is a precise success type under `mypy --strict`; runtime validation alone is not enough. `Path`, `ErrorCode`, `ValidationError`, `Ok[T]`, `Err`, and `Result[T]` come from `templates/result.py`; copy it. The schema base:

```python
class Schema[T](ABC):
    @abstractmethod
    def parse_at(self, raw: object, path: Path) -> Result[T]: ...

def parse[T](schema: Schema[T], raw: object) -> Result[T]:
    return schema.parse_at(raw, [])
```

`T` *is* the inferred type; Python has no separate `Infer` alias, so document that and pin it with `assert_type`. Python cannot map a runtime `{field: Schema}` dict into a typed record, so take the output class as an argument and let `T` bind from it:

```python
def object_schema[T](output: type[T], shape: Mapping[str, Schema[object]]) -> Schema[T]: ...

user = object_schema(UserProfile, {"id": brand(string(), UserIdBrand), "email": string().min(3)})
```

Not `object_schema[UserProfile]({...})`: only a generic class can be subscripted. On a function, mypy reports "Type application is only supported for generic classes" and the call raises `TypeError` at runtime. `Schema[object]` is fine *inside* the shape map so heterogeneous fields type-check; after the field schemas succeed, one `typing.cast(T, out)  # noqa: TID251  # why` at assembly is honest. Publishing `Any` from `parse` turns that escape hatch into the API.

**Navigable modules.** Cut by family (`errors`, `result`, `primitives`, `objects`, …), not by kind. Extracting a 30-line `errors.py` and leaving a 400-line core is not a split: the leftover is what needed cutting. `__init__.py` re-exports the intended public API, not every implementation class.

### Done when

1. Every public return is `Schema[T]`/`Result[T]` with `T` bound from an argument, never `dict[str, Any]` or `dict[str, object]`.
2. Bad input returns an `Err` with a closed `ErrorCode`; `raise` is for programmer bugs.
3. Brand separation is proven under mypy (a misuse line under `# type: ignore[arg-type]`), and `assert_type` pins the happy path.
4. Every module is cut by family; a stranger finds `ValidationError`, `Result`, and the main constructors in three files or fewer; `__all__` lists the DSL surface, not the internals.
5. The README shows one happy-path example, including how to read the output type.
6. The package ships `py.typed` (PEP 561), and `uv run --with pyright pyright --verifytypes <pkg> --ignoreexternal` reports a type completeness score of 100% (it exits 1 below that).

## Testing

```python
result: User = load_untyped()        # passes: Any is accepted, nothing is checked
assert_type(load_untyped(), User)    # fails: Expression is of type "Any", not "User"
```

`assert_type` is a no-op at runtime and compares exact types. `reveal_type` is for debugging; remove it before committing. After writing a new pin, change the asserted type once and confirm mypy goes red.

Rejected misuse and brand separation, in a never-called function so nothing runs them:

```python
def _rejected_misuse(u: Branded[str, UserIdBrand]) -> None:
    parse_id(42)  # type: ignore[arg-type]  # a number is not a valid id
    take_order(u)  # type: ignore[arg-type]  # UserId is not OrderId
```

If a refactor widens `parse_id` or collapses the brands, the ignore becomes unused and `warn_unused_ignores` (in strict) fails the check.

## Sources

| Question | Authority |
|---|---|
| Behavior: syntax, `with`, `match`, the data model | Language Reference, <https://docs.python.org/3/reference/> |
| A stdlib module, function, or class | Library Reference, <https://docs.python.org/3/library/> |
| Which version added or changed it | What's New, <https://docs.python.org/3/whatsnew/>; cite it for every version claim |
| A static-typing rule (assignability, variance, narrowing) | The typing specification, <https://typing.python.org/en/latest/spec/>, which supersedes per-PEP prose |
| An exact guarantee or rationale | The PEP itself, with status Final, <https://peps.python.org/> |
| A tool option | uv <https://docs.astral.sh/uv/>, ruff <https://docs.astral.sh/ruff/>, mypy <https://mypy.readthedocs.io/>, pyright <https://microsoft.github.io/pyright/>, pyrefly <https://pyrefly.org/>, pydantic <https://docs.pydantic.dev/>; date any "current version" claim |

When unsure of a typing rule, reproduce it in a scratch file under `mypy --strict` before stating it.
