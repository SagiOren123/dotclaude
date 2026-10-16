# Python anti-patterns

Each reads as reasonable, passes a casual review, and often passes a lax checker. Each is a bug, a hole
a strict checker would have closed, or code fighting the language.

- [Idioms](#idioms)
- [Typing](#typing)
- [Data modeling](#data-modeling)
- [Tooling](#tooling)
- [Testing](#testing)

## Idioms

### Bare `except` (or broad `except Exception`) that swallows

```python
try:
    result = risky()
except Exception:          # ← catches everything, including the bug you needed to see
    result = None
```

This hides `AttributeError`, `TypeError`, a typo — every programming error becomes a silent `None`. Catch
the **specific** exception you can handle (`except TimeoutError:`), and let the rest propagate. A bare
`except:` is worse still: it also eats `KeyboardInterrupt` and `SystemExit`.

### LBYL pre-check that races

```python
if os.path.exists(path):
    with open(path) as f:   # ← the file can vanish between the check and the open
        ...
```

The check and the use are not atomic. Just open it and catch `FileNotFoundError` — EAFP is both simpler
and correct.

### Truthiness test that eats a valid `0` / `""`

```python
def label(count: int | None) -> str:
    if not count:           # ← True for both None AND 0
        return "none"
    return str(count)
```

`0` is a legitimate count and takes the wrong branch. Test `if count is None:` when `None` is the case
you mean.

### `range(len(...))` instead of `enumerate`/`zip`

```python
for i in range(len(names)):
    print(i, names[i])      # ← index bookkeeping Python does for you
```

`for i, name in enumerate(names):`. If you are indexing two lists in lockstep, it's a `zip(..., strict=True)`.

### Manual accumulation loop that is a comprehension

```python
out = []
for x in xs:
    out.append(x * 2)       # ← the whole body is a transform
```

`out = [x * 2 for x in xs]`. And if you only `sum`/`any`/`next` over it, use a generator expression and
build no list at all.

### `os.path` string surgery

```python
full = os.path.join(base, sub, name + ".txt")   # ← stringly-typed paths
if os.path.splitext(full)[1] == ".txt": ...
```

`Path(base) / sub / f"{name}.txt"`, then `.suffix == ".txt"`. `pathlib` is typed, composable, and reads
as paths rather than strings.

### Mutable default argument

```python
def add(item, bucket=[]):   # ← the SAME list is shared across every call
    bucket.append(item)
    return bucket
```

The default is evaluated once at definition, so calls accumulate into one shared list. Use `None`:
`def add(item, bucket=None): bucket = [] if bucket is None else bucket`.

### String-building a query across a trust boundary

```python
cursor.execute(f"SELECT * FROM users WHERE id = {user_id}")   # ← injection
```

An f-string interpolates untrusted input straight into SQL. Use the driver's parameters
(`execute("… WHERE id = ?", (user_id,))`), or a t-string (3.14) with a t-string-aware API — the point of
t-strings is exactly this boundary.

### One 400+ line module that owns errors, results, and every constructor

```
schema.py   # ValidationError, Ok/Err, StringSchema, ObjectSchema, parse, …  ← navigation tax
```

Types can be perfect and the package still hard to work in. Extracting `errors.py` while leaving a
400+ line core is not done — the leftover is the thing that needed cutting.
[`naming-and-structure.md`](naming-and-structure.md) owns the split and the export rule.

## Typing

### `Any` at the boundary, silently untyping everything downstream

```python
def load_user() -> Any:                 # ← the leak
    return requests.get("/api/user").json()

user = load_user()
user.emial                              # no error — Any disabled the check
```

`-> Any` makes every consumer of `user` unchecked. Return the real type, or `dict[str, object]` and
narrow. `mypy --strict` does not flag an explicit `-> Any` (only the opt-in `disallow_any_explicit`
does), so the fix is to not declare it.

### Optional left implicit by a `None` default

```python
def greet(name: str = None) -> str:     # ← type says str, default says otherwise
    return f"hi {name}"
```

The type is a lie — `name` can be `None`. Spell it: `name: str | None = None`, then handle the `None`.
A strict checker rejects the incompatible default; a lax one ships the bug.

### Typing a read-only parameter as an invariant `list`, which rejects a subtype

```python
def total(invoices: list[Invoice]) -> Decimal: ...

paid: list[PaidInvoice] = load_paid()   # PaidInvoice is a subclass of Invoice
total(paid)                             # error: list[PaidInvoice] is not a list[Invoice]
```

`list[T]` is **invariant**: a `list[PaidInvoice]` is not a `list[Invoice]`, because `total` would be
free to append a plain `Invoice` into your list of `PaidInvoice`. That is the checker protecting you, not
a false positive. When the parameter is **read-only**, type it with the covariant supertype and both
pass: `Sequence[Invoice]`, or `Iterable[Invoice]` if you only iterate. Wide, read-only inputs; the
concrete `list` only when you actually mutate it.

### `cast` used to silence a real mismatch

```python
data = cast(list[int], response.json())   # ← no check; crashes at runtime if it's not
```

`cast` has zero runtime effect — if `response.json()` is a dict, this explodes later, far from here.
Narrow (`isinstance`) or validate (pydantic at the boundary). Reserve `cast` for types the checker
genuinely can't follow, with a comment saying why it's safe.

### Bare `# type: ignore` / blanket `# noqa`

```python
result = legacy_call()  # type: ignore   # ← hides this error and every future one on the line
```

A bare suppression silences *every* error on the line forever, including new ones a refactor
introduces. Use `# type: ignore[assignment]` or `# noqa: RULE` with the specific code and a reason —
with `--strict`'s `warn_unused_ignores`, the mypy one self-cleans when the underlying error disappears.

### `typing.List` / `typing.Dict` instead of builtins

```python
from typing import List, Dict
def f(xs: List[int]) -> Dict[str, int]: ...   # ← deprecated aliases
```

PEP 585 made the builtins subscriptable years ago: `list[int]`, `dict[str, int]`. The `typing` aliases
are legacy noise (`ruff` rule `UP` flags them).

### `Any`-typed `**kwargs` swallowing the contract

```python
def configure(**kwargs: Any) -> None:   # ← every keyword is unchecked
    ...
```

`**kwargs: Any` opts the whole call surface out of checking. Prefer explicit keyword parameters, a
`TypedDict` via `Unpack`, or at least `**kwargs: object` so the body must narrow before use.

### A typed library whose public result is `Any` or `dict[str, object]`

```python
def object_(shape: Mapping[str, Schema[Any]]) -> Schema[dict[str, Any]]: ...        # ← Infer is dead
def object_(shape: Mapping[str, Schema[object]]) -> Schema[dict[str, object]]: ...  # ← still dead
def parse(...) -> Any: ...                                                          # ← leaks everywhere
```

`dict[str, object]` is not a fix for `Any` — callers still have no field types. Prefer
`object_schema(UserProfile, {...}) -> Schema[UserProfile]`. A single commented `cast` at assembly,
after the field schemas validated, is an honest escape hatch:

```python
return Ok(cast(UserProfile, out))   # keys checked by field schemas
```

Publishing `Any` turns the escape hatch into the API. See [`builder-dsl.md`](builder-dsl.md).

## Data modeling

### Boolean/optional soup instead of a union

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
See [`illegal-states.md`](illegal-states.md).

### Mutable default on a dataclass field

```python
@dataclass
class Cart:
    items: list[str] = []      # ← dataclass raises, and the intent (shared list) is a bug anyway
```

A mutable default is the shared-state trap; `@dataclass` rejects a bare `[]`. Use
`field(default_factory=list)`.

### A dict passed around as an ad-hoc record

```python
def price(order: dict) -> Decimal:     # ← what keys? what types? nobody knows
    return order["qty"] * order["unit"]
```

An untyped `dict` is a record with no contract — a typo'd key is a `KeyError` at runtime and the checker
can't help. Use a dataclass (you own it) or a `TypedDict` (you're annotating a dict you don't own).

### Mutable-by-default model

```python
@dataclass                     # ← not frozen: anyone can mutate it anywhere
class User:
    id: int
    email: str
```

A shared mutable record invites spooky-action-at-a-distance bugs and can't be a dict key. Default to
`frozen=True, slots=True`; drop `frozen` only when in-place mutation is a deliberate, justified need.

### pydantic everywhere, including the core

```python
class User(BaseModel): ...          # used as the internal type in every function signature
def charge(user: User) -> None: ... # ← validation cost + library coupling on already-valid data
```

pydantic belongs at the **boundary**. Threading a `BaseModel` through internal code couples the core to
the validation library and re-pays validation cost on trusted data. Validate at the edge, convert to a
stdlib dataclass, pass that inward.

### Calling `.model_validate` on an `Annotated` / bare union alias

```python
TaskEvent = Annotated[Created | Cancelled, Field(discriminator="type")]
TaskEvent.model_validate(raw)   # ← AttributeError: union/Annotated has no model_validate
```

Discriminated unions are parsed with **`TypeAdapter(TaskEvent).validate_python(raw)`** (or a
`RootModel`). See [`boundary-validation.md`](boundary-validation.md).

### Validating trusted internal data over and over

```python
def step2(u: User) -> None:
    assert u.email and "@" in u.email    # ← already validated at the boundary
```

Re-checking data your own boundary already validated is noise that hides where validation actually
happens. Validate once, at the edge; trust the type afterward.

### `Enum` compared to raw values by accident

```python
class Status(Enum):
    OPEN = "open"

if status == "open":           # ← Status.OPEN != "open" for a plain Enum; always False
    ...
```

A plain `Enum` member is not equal to its value. Compare against the member (`status is Status.OPEN`), or
use `StrEnum` if you genuinely need string interop — deliberately, not by accident.

## Tooling

### `pip install` into an ambient venv, no lockfile

```bash
python -m venv .venv && pip install httpx pydantic    # ← nothing pins the resolution
```

No lockfile means "reproducible" is a hope. The next `pip install` resolves differently, CI drifts from
local, and a transitive bump breaks a build nobody changed. Use `uv add` + committed `uv.lock`, and
`uv sync` to reproduce.

### Hand-editing the lockfile or committing only `pyproject.toml`

Editing `uv.lock` by hand desyncs it from the resolver; committing `pyproject.toml` without `uv.lock`
throws away the exact resolution. Change dependencies with `uv add`/`uv remove`; commit both files;
gate CI with `uv sync --locked`.

### black + isort + flake8 + pyupgrade, four tools four configs

```
.flake8   .isort.cfg   pyproject.toml[tool.black]   ...
```

Four tools that overlap, disagree at the edges, and quadruple the config surface and the CI time.
`ruff` does all of it in one binary from one `[tool.ruff]` block. Migrate; delete the rest.

### Config scattered across dotfiles

`setup.cfg`, `mypy.ini`, `.flake8`, `pytest.ini`, `tox.ini` — each a separate place a setting can hide.
Consolidate into `pyproject.toml` (`[tool.*]`). One file to read, grep, and review.

### `strict` skipped "for now"

```toml
[tool.mypy]
ignore_missing_imports = true      # ← global, and no strict
```

A global `ignore_missing_imports` silences real errors alongside the third-party noise, and skipping
strict means `Any` spreads unchecked. Turn on `strict = true`; scope `ignore_missing_imports` to the
specific untyped modules via `[[tool.mypy.overrides]]`.

### Flat layout that tests the working directory, not the package

```
myproj/mypkg/...        # importable because it's just sitting in CWD
myproj/test_*.py
```

Tests pass against local files that may not match what gets packaged (missing `__init__`, data files,
entry points). Use `src/` layout so imports resolve to the installed package and tests exercise what
ships.

## Testing

### Trusting a typed assignment from an `Any`

```python
def test_load() -> None:
    result: User = load_untyped()    # ← returns Any; the annotation is accepted, nothing is checked
    assert result.name == "Ada"
```

`Any` passes silently into a typed name, so the test's types prove nothing about `load_untyped`. Pin the
public type with `assert_type(load_untyped(), User)` — it fails on `Any` — or narrow/validate first.

### The type check not run in CI, or run on `src` only

```bash
uv run mypy --strict src     # ← assert_type pins and typed tests never run
uv run pytest                # runtime green; type layer in tests still broken
```

A checker that only runs in someone's editor lets a type regression ship, and one that skips `tests/`
skips the type-level tests. The gate is `mypy --strict src tests` in the test job, next to `pytest`.

### A test with no real assertion

```python
def test_process() -> None:
    process(data)                    # ← ran it; asserted nothing
```

Executing the code is not testing it — this only catches an exception, not a wrong result. Assert the
output, the state change, or the raised error.

### Testing the language instead of your logic

```python
def test_user_stores_fields() -> None:
    u = User(id=1, name="Ada")
    assert u.id == 1 and u.name == "Ada"     # ← testing @dataclass, not your code
```

This verifies that `@dataclass` assigns fields — which is Python's job, already tested. Spend the test on
*your* branches and edge cases.

### Only the happy path

```python
def test_parse() -> None:
    assert parse("user_42") == "42"          # ← what about "", "order_1", None?
```

The bugs live in the error branches. Test the empty input, the wrong prefix, the boundary, and the raised
exception (`pytest.raises`) — half the contract is what the function *rejects*.

### `try/except` instead of `pytest.raises`

```python
def test_rejects_empty() -> None:
    try:
        parse("")
    except ValueError:
        pass                          # ← passes even if parse("") never raises
```

If `parse("")` doesn't raise, this test still passes — it asserts nothing. Use
`with pytest.raises(ValueError):`, which *fails* when the exception doesn't happen.

### Order-dependent tests sharing mutable state

```python
_cache: dict[str, int] = {}          # ← module-level state two tests both touch

def test_a() -> None: _cache["x"] = 1
def test_b() -> None: assert "x" in _cache    # passes only if test_a ran first
```

Tests must be independent and order-free. Use a fixture that builds fresh state per test; never share a
mutable module global between tests.
