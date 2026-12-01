---
name: py-rules
description: "Non-negotiables for any Python code: typing, dataclass/pydantic models, idioms, pytest and assert_type, uv/ruff/mypy/pyrefly and pyproject.toml, and PEP/stdlib lookups. Load before writing, changing, fixing, or reviewing it, including a snippet in a chat answer."
---

# Python Engineering

Non-negotiable means you never drop one of these rules on your own judgement. Where the project's own config, its CLAUDE.md, or the user says otherwise, follow that and name the rule you are departing from.

**Scope: the Python language, its type system, and its standard toolchain.** Web frameworks (FastAPI/Django/Flask) and their request/response typing are out; these rules hold in a CLI, a library, a data pipeline, or a service.

Each section links its part of [reference.md](reference.md), which holds the reasons and worked examples; read that part when a case is borderline. Before stating a version, a PEP guarantee, or a tool option as fact, check it against [Sources](reference/sources.md).

## Baseline

[reference: Baseline](reference/baseline.md), [Tooling](reference/tooling.md)

- **Python 3.14**, the system interpreter here (3.15 is out since October 2026). Write the newest syntax the project's `requires-python` floor allows (3.14 for a new project), with no compatibility shims for older versions.
- **Lints are the rules:** [templates/tools.toml](templates/tools.toml), the ruff selection plus `mypy` strict and its opt-ins. Fix the code a lint flags. To quiet one on one line, give its code and the reason: `# noqa: TID251  # why`, `# type: ignore[arg-type]  # why`.
  - New project (an empty dir; or a fresh `uv init` stub with no `[tool.*]` tables, where you skip the `uv init`): `uv init --package --python 3.14 && cat <skill dir>/templates/tools.toml >> pyproject.toml && uv add --dev mypy pytest ruff && mkdir tests && touch tests/conftest.py`.
  - Existing code: keep its config and its strict checker (`pyright`/`basedpyright` strict stays). With no lint config, run the Gate on its config as it stands and propose the tables in the hand-back: appending them would flag code the task never touched.
- **`uv`** manages the interpreter, env, and lockfile; **`ruff`** lints and formats; **`pytest`** runs tests. Not `pip` + `venv` + `black` + `isort` + `flake8`. `pyproject.toml` is the only config file.
- **`src` layout**, tests under `tests/`, so tests import the installed package, not the working directory.
- **Commit `uv.lock`**; change dependencies with `uv add`/`uv remove`, never by hand. Before a release, audit it and import the built wheel outside the project ([how](reference/tooling.md)).

## Gate

Done when this passes. Run it as one command; rerun all of it after each fix:

```bash
uv run ruff format && uv run ruff check --fix --output-format concise && uv run mypy && uv run pytest -q
```

CI: `uv sync --locked`, then `ruff format --check` and `ruff check` without `--fix`. A project on another strict checker runs it in place of `uv run mypy`. A project without `uv` or a `src`/`tests` layout runs the same four through its own runner, on every source and test path (`mypy --strict src tests` when its config sets no `files`). A snippet in a chat answer has no project: when you can, run `uvx ruff check` and `uvx mypy --strict` on it in a scratch file; check it against the rules either way.

## Types

[reference: Types](reference/types.md)

- **At an untyped edge take `object` (or `dict[str, object]`) and narrow.** `Any` from an untyped call (`json.loads`) spreads silently, and no lint sees it ([Any vs object](reference/types.md#any-vs-object)).
- **Annotate at boundaries; infer locals**: parameters, public return types, and module-level or exported values.
- **Read-only parameters take the widest abstract type** (`Sequence`, `Iterable`, `Mapping`); a `list[Sub]` is not a `list[Base]` ([why](reference/types.md#read-only-parameters)). Return the concrete type. A callback whose result you ignore is `Callable[..., object]`, not `Callable[..., None]`.
- **`Protocol` for structural contracts** when you only need the methods you call, not a base class.
- **Narrow** with `isinstance`/`match`/`is None`/`TypeIs`. `TypeIs` over `TypeGuard`, unless the check is partial or the target is not a subtype of the parameter ([why](reference/types.md#generics-and-narrowing-notes)).
- **`Literal` for bare flags at a boundary, `Final` for constants, `NewType` for IDs** that share a runtime type but must not mix (`UserId` vs `OrderId`).

## Data modeling

[reference: Data modeling](reference/data-modeling.md)

- **Model so illegal states are unrepresentable.** Booleans and optionals that can contradict each other are a union of variants, matched exhaustively. mypy's `exhaustive-match` fails a missing case; where a project lacks it, end the `match` in `assert_never` ([example](reference/data-modeling.md#exhaustive-unions)).
- **Internal records are `@dataclass(frozen=True, slots=True)`**; mutability is a decision you justify. Never put `functools.cached_property` on such a record: a slotted class rejects it at runtime, and mypy misses it ([fix](reference/data-modeling.md#dataclass-and-enum-notes)).
- **A named value set with behavior, or one you match exhaustively, is an `Enum`/`StrEnum`**, compared by member (`status is Status.OPEN`): a plain `Enum` member never equals its raw value.
- **No untyped `dict` as a record**: a dataclass when you own the type, a `TypedDict` when you annotate a dict you don't.
- **Validate external data once, at the boundary**, with pydantic v2, into a trusted internal type. pydantic does not leak into core signatures, and nothing downstream re-validates. A discriminated union is parsed with `TypeAdapter` (or a `RootModel`), never `.model_validate` on the union alias ([why](reference/data-modeling.md#pydantic-at-the-boundary)).

## Code

[reference: Code](reference/code.md)

- **`try` wraps the one operation that can fail** and catches the specific exception it raises.
- **No `assert` outside tests** for a precondition or anything the code relies on: `python -O` strips it. Raise (`ValueError` for a violated precondition); ruff `S101` enforces it.
- **An error message states the exact condition that failed and marks each interpolated value** (`f"not a probability: {p=}"`), so it is true, unambiguous, and greppable. Never guess the cause: an `OSError` from `rmdir` is "could not remove", not "already deleted".
- **Test `is None`, not truthiness,** wherever `0`, `""`, or `[]` is a valid value.
- **Untrusted input never gets string-built into SQL, HTML, or shell**: driver parameters, an argument list, or a t-string-aware API.
- **No work at import time**: no I/O, network, `print`, or heavy computation at module level; a script runs under `if __name__ == "__main__":`. Module-level state is immutable.
- **`__all__` lists the public surface** of a module others import from. Under `--strict` (`no_implicit_reexport`), a name a module only imports, as in an `__init__.py`, is re-exported only if `__all__` lists it or it is imported `as` itself.

## Typed libraries (schema, codec, builder)

A library whose *callers* depend on the types it infers has a stricter bar. [reference: Typed libraries](reference/typed-libraries.md) owns it, with [templates/result.py](templates/result.py), and its [Done when](reference/typed-libraries.md#done-when) list is the done-check.

## Testing

[reference: Testing](reference/testing.md), [templates/example_test.py](templates/example_test.py). Language-neutral test rules are the `tdd` skill's.

- **pytest**: plain `assert`, fixtures for setup, `@pytest.mark.parametrize` for input/output variation, `tmp_path`/`monkeypatch` instead of the real filesystem or environment.
- **`assert_type` pins public return types** and fails on `Any`, which a typed assignment (`x: User = untyped()`) silently accepts.
- **Rejected misuse is a test**: a `# type: ignore[code]` line in a never-called function, which `warn_unused_ignores` turns red once the misuse stops being an error.
- **`hypothesis`** where a property holds across an input space: round-trips, invariants, agreement with a slow oracle.

## Review

For someone else's Python, or your own diff before calling it done:

1. Run `git diff -U0 -- '*.py' | rg -nP '^\+.*(\bAny\b|cast\(|type: ignore|noqa|__future__|typing_extensions|@dataclass(?!\(.*frozen=True)|\.model_validate\()'` (whole code: `rg -nP --type py '<same pattern without ^\+.*>'`). Justify each hit by a rule above, or rewrite it.
2. Walk every rule in each section the diff touches. Each finding names the rule and the line.

Done when every hit is resolved, every touched section is walked, and, for your own change, the Gate passes.
