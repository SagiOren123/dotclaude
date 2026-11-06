---
name: py-rules
description: "Non-negotiables for any Python code: typing, dataclass/pydantic models, idioms, pytest and assert_type, uv/ruff/mypy/pyrefly and pyproject.toml, and PEP/stdlib lookups. Load before writing, changing, fixing, or reviewing it, including a snippet in a chat answer."
---

# Python Engineering

Non-negotiable means you never drop one of these rules on your own judgement. Where the project's own config, its CLAUDE.md, or the user says otherwise, follow that and name the rule you are departing from.

**Scope: the Python language, its type system, and its standard toolchain.** Web frameworks (FastAPI/Django/Flask) and their request/response typing are out; these rules hold in a CLI, a library, a data pipeline, or a service.

Each section links its part of [reference.md](reference.md), which holds the reasons and worked examples; read that part when a case is borderline. Before stating a version, a PEP guarantee, or a tool option as fact, check it against [Sources](reference.md#sources).

## Baseline

- **Python 3.14**, the system interpreter here (3.15 is out since October 2026). Write current syntax, with no compatibility shims or `typing_extensions` backports for older versions.
- **No `from __future__ import annotations`.** PEP 649/749 defer annotations by default, so forward references need no quotes, and the import turns them back into strings that runtime readers see ([why](reference.md#deferred-annotations)).
- **A strict type check is the gate.** `mypy --strict` by default; a project already on `pyright`/`basedpyright` strict keeps it. One strict checker, green on `src` and `tests`.

## Types

[reference: Types](reference.md#types)

- **`Any` is a bug you have not diagnosed yet.** It disables checking for everything it touches and spreads silently, and `--strict` does not flag an explicit one. At an untyped edge take `object` (or `dict[str, object]`) and narrow; a deliberate `Any` carries a comment saying why ([Any vs object](reference.md#any-vs-object)).
- **Annotate at boundaries; infer locals**: parameters, public return types, and module-level or exported values.
- **Read-only parameters take the widest abstract type** (`Sequence`, `Iterable`, `Mapping`); a `list[Sub]` is not a `list[Base]` ([why](reference.md#read-only-parameters)). Return the concrete type. A callback whose result you ignore is `Callable[..., object]`, not `Callable[..., None]`.
- **`Protocol` for structural contracts** when you only need the methods you call, not a base class.
- **Narrow, don't `cast`.** `isinstance`/`match`/`is None`/`TypeIs` keep the check; `cast` skips it and carries a comment saying why it is safe. `TypeIs` over `TypeGuard`, unless the check is partial or the target is not a subtype of the parameter ([why](reference.md#generics-and-narrowing-notes)).
- **`Literal` for bare flags at a boundary, `Final` for constants, `NewType` for IDs** that share a runtime type but must not mix (`UserId` vs `OrderId`).
- **Every suppression carries a reason after its code**: `# type: ignore[arg-type]  # why`.

## Data modeling

[reference: Data modeling](reference.md#data-modeling)

- **Model so illegal states are unrepresentable.** Booleans and optionals that can contradict each other are a union of variants, matched exhaustively, ending in `assert_never` so a new variant fails the type check ([example](reference.md#exhaustive-unions)).
- **Internal records are `@dataclass(frozen=True, slots=True)`**; mutability is a decision you justify. Never put `functools.cached_property` on such a record: a slotted class rejects it at runtime, and mypy misses it ([fix](reference.md#dataclass-and-enum-notes)).
- **A named value set with behavior, or one you match exhaustively, is an `Enum`/`StrEnum`**, compared by member (`status is Status.OPEN`): a plain `Enum` member never equals its raw value.
- **No untyped `dict` as a record**: a dataclass when you own the type, a `TypedDict` when you annotate a dict you don't.
- **Validate external data once, at the boundary**, with pydantic v2, into a trusted internal type. pydantic does not leak into core signatures, and nothing downstream re-validates. A discriminated union is parsed with `TypeAdapter` (or a `RootModel`), never `.model_validate` on the union alias ([why](reference.md#pydantic-at-the-boundary)).

## Code

[reference: Code](reference.md#code)

- **`try` wraps the one operation that can fail** and catches the specific exception it raises.
- **Test `is None`, not truthiness,** wherever `0`, `""`, or `[]` is a valid value.
- **Untrusted input never gets string-built into SQL, HTML, or shell**: driver parameters, an argument list, or a t-string-aware API.
- **No work at import time**: no I/O, network, `print`, or heavy computation at module level; a script runs under `if __name__ == "__main__":`. Module-level state is immutable.
- **`__all__` lists the public surface** of a module others import from. Under `--strict` (`no_implicit_reexport`), a name a module only imports, as in an `__init__.py`, is re-exported only if `__all__` lists it or it is imported `as` itself.
- **`ruff format` decides formatting**; do not hand-format against it.

## Tooling

[reference: Tooling](reference.md#tooling)

- **`uv`** manages the interpreter, env, and lockfile; **`ruff`** is the one lint and format tool; **`pytest`** runs tests. Not `pip` + `venv` + `black` + `isort` + `flake8`.
- **`pyproject.toml` is the only config file.** A new project starts from [templates/pyproject.toml](templates/pyproject.toml): the ruff rule set, `mypy` strict plus its opt-ins, pyrefly strict for the editor, and per-module ignores for untyped imports.
- **`src` layout**, tests under `tests/`, so tests import the installed package, not the working directory.
- **Commit `uv.lock`**; change dependencies with `uv add`/`uv remove`, never by hand; CI runs `uv sync --locked`.

## Typed libraries (schema, codec, builder)

A library whose *callers* depend on the types it infers has a stricter bar. [reference: Typed libraries](reference.md#typed-libraries) owns it, with [templates/result.py](templates/result.py), and its [Done when](reference.md#done-when) list is the done-check.

## Testing

[reference: Testing](reference.md#testing), [templates/example_test.py](templates/example_test.py). Language-neutral test rules are the `testing` skill's.

- **pytest**: plain `assert`, fixtures for setup, `@pytest.mark.parametrize` for input/output variation, `tmp_path`/`monkeypatch` instead of the real filesystem or environment.
- **A raised error is asserted with `pytest.raises(E, match=…)`**, never a `try`/`except` that passes when nothing raises.
- **The type check runs on `tests` too.** `assert_type` pins public return types and fails on `Any`, which a typed assignment (`x: User = untyped()`) silently accepts.
- **Rejected misuse is a test**: a `# type: ignore[code]` line in a never-called function, which `warn_unused_ignores` turns red once the misuse stops being an error.
- **`hypothesis`** where a property holds across an input space: round-trips, invariants, agreement with a slow oracle.

## Gate

These must pass:

```bash
uv run ruff check
uv run ruff format --check
uv run mypy --strict src tests   # or the project's strict checker, on the same paths
uv run pytest
```

A project without `uv` or a `src`/`tests` layout runs the same four through its own runner, on every source and test path. A snippet in a chat answer has no project: when you can, run `uvx ruff check` and `uvx mypy --strict` on it in a scratch file; check it against the rules either way.

## Review

For someone else's Python, or your own diff before calling it done:

1. Grep the diff for `Any`, `cast(`, `type: ignore`, `noqa`, `sys.version_info` and `typing_extensions` (old-version shims), and `@dataclass` without `frozen=True`: each hit is gone or carries a comment that justifies it. Grep it for `from __future__ import annotations` and `.model_validate` on a union: each hit is gone.
2. Walk every rule in each section the diff touches. Each finding names the rule and the line.

Done when every grep hit is resolved, every touched section has been walked, and, for your own change, the Gate passes.
