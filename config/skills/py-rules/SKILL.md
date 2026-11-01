---
name: py-rules
description: "Non-negotiables for any Python code: typing, dataclass/pydantic models, idioms, pytest and assert_type, uv/ruff/mypy and pyproject.toml, and PEP/stdlib lookups. Load before writing, changing, fixing, or reviewing it, including a snippet in a chat answer."
---

# Python Engineering

Non-negotiables for any Python code. These are defaults, not overrides: where the project's own config, its CLAUDE.md, or the user says otherwise, follow them and name the rule you are departing from.

**Scope: the Python language, its type system, and its standard toolchain.** Web frameworks
(FastAPI/Django/Flask) and their request/response typing are out of scope; these rules are
language-core and framework-agnostic — as true in a CLI, a library, a data pipeline, or a service.

## Baseline

- **Python 3.14+** recommended (3.15, October 2026, is current); **3.12 is the floor** — that is where
  PEP 695 generics (`type Alias`, `class C[T]`, `def f[T]`) land. Write 3.12+ syntax; gate anything
  newer behind a version note.
- **PEP 649/749 deferred annotations are the default in 3.14.** Forward references just work — **do not
  add `from __future__ import annotations`** on 3.14+ (it changes evaluation semantics and is no longer
  needed). On a 3.12/3.13 floor, the `__future__` import is still the way to get string annotations.
- **A strict type check is the gate, and it is not optional.** The type checker is the test that runs
  on every keystroke. `mypy --strict` is the default; a project already on `pyright`/`basedpyright`
  strict keeps it. One strict checker, green, is the contract.
- **`Any` is a bug you have not diagnosed yet.** It disables checking for everything it touches and
  spreads silently. At an untyped boundary take the value as a precise type or `object` and **narrow** —
  never let `Any` be the answer. An explicit `Any` needs a comment saying why.

## Idioms

- **EAFP over LBYL.** `try/except` around the operation, not a wall of pre-checks that still races. Catch
  the **specific** exception; a bare `except:` (or `except Exception` that swallows) hides bugs.
- **Comprehensions and generators over manual accumulation loops** — when the body is a transform or a
  filter. A generator (`yield`, or a `(... for ...)` expression) for anything lazy or large; do not build
  a list you only iterate once.
- **A context manager for every resource.** Files, locks, connections, `tempfile` — `with`, never a
  manual `close()` in a `finally`. Write your own with `contextlib.contextmanager` when you own the
  resource.
- **`pathlib.Path`, not `os.path` string surgery.** **f-strings** for interpolation (and **t-strings**,
  3.14, when a template needs safe/custom processing). **`match`** for structural dispatch over a chain
  of `isinstance`.
- **Follow PEP 8, and let `ruff format` decide the formatting.** Do not hand-format or argue with the
  formatter — its output is the house style.

## Types

- **Annotate at boundaries; infer locals.** Annotate **function parameters**, **public return types**,
  and **module-level/exported values** — the contracts other code binds to. A local you immediately
  assign does not need an annotation the checker already infers.
- **`X | None`, never a bare optional left implicit.** An argument that can be `None` says so in its
  type. Do not rely on a `None` default to imply it — spell the type.
- **`Protocol` for structural contracts.** Depend on the shape (a `Protocol` with the methods you call),
  not a concrete base class, when you only need "something that quacks like this."
- **PEP 695 generics.** `def first[T](xs: list[T]) -> T` and `class Box[T]` — no `TypeVar` import, no
  `Generic` base, and the type parameter is properly scoped. Reach for the old `TypeVar` only to support
  a <3.12 floor.
- **Narrow, don't `cast`.** `isinstance`/`match`/`is None`/`TypeIs` keep the check; `cast` skips it and
  needs a comment saying why it is safe.

## Data modeling

- **Model so illegal states are unrepresentable.** A frozen dataclass or a union of variants beats a bag
  of optional fields that can contradict each other. If a combination must never occur, the type must
  make it impossible — then `match` exhaustively over it.
- **Stdlib-first for internal models:** `@dataclass(frozen=True, slots=True)`, `Enum`/`StrEnum`,
  `NamedTuple`. Frozen by default; mutability is a decision you justify.
- **Validate external data at the boundary.** Untrusted input — an HTTP body, a config file, an env var —
  is parsed and validated **once, at the edge**, with `pydantic` v2, into a trusted internal type. The
  core stays stdlib; `pydantic` does not leak into every function signature.

## Tooling

- **`uv`** manages the environment, the lockfile, and dependency resolution; **`ruff`** is the one lint +
  format tool; **`pytest`** runs the tests. Not `pip` + `venv` + `black` + `isort` + `flake8`.
- **`pyproject.toml` is the single config surface** — `[project]`, `[tool.ruff]`, `[tool.mypy]`,
  `[tool.pytest.ini_options]`. No `setup.py`, no `setup.cfg`, no scattered dotfiles.
- **`src`-layout** (`src/pkg/…`) so tests run against the installed package, not the working directory.

## Testing

- **pytest, AAA, one behavior per test**, descriptive names that state the behavior under test. Plain
  `assert`; fixtures for setup; `@pytest.mark.parametrize` instead of copy-pasted cases.
- **The type check is part of the suite**, on `src` **and** `tests` — type-level pins (`assert_type`)
  live in tests. **`src` green with `tests` red is not done.**
- **Pin public types with `assert_type`.** `Any` slips silently through assignment, calls, and attribute
  access; `assert_type(x, T)` checks the exact type and fails on `Any`, so a leak shows up in the suite.

## Gate

A change is done when it clears [references/review.md](references/review.md) for the sections it touches and these pass:

```bash
uv run ruff check
uv run ruff format --check
uv run mypy --strict src tests   # or the project's strict checker, on the same paths
uv run pytest
```

A project without `uv` or a `src`/`tests` layout runs the same four through its own runner, on every source and test path. A snippet in a chat answer has no project: when you can, run `uvx ruff check` and `uvx mypy --strict` on it in a scratch file; walk review.md either way.

## Where things live

| Task | Read |
|---|---|
| Review, audit, or fix Python; the done-check for your own | [references/review.md](references/review.md) |
| Bugs that pass a lax checker and read as correct | [references/anti-patterns.md](references/anti-patterns.md) |
| EAFP, truthiness, comprehensions, unpacking, f-/t-strings, walrus | [references/pythonic.md](references/pythonic.md) |
| Context managers, generators, async, `match`, `functools` | [references/resources-and-flow.md](references/resources-and-flow.md) |
| Naming, module split, `__all__`, imports, docstrings | [references/naming-and-structure.md](references/naming-and-structure.md) |
| Annotate vs infer, `X \| None`, `Any` vs `object`, deferred annotations | [references/annotations-and-inference.md](references/annotations-and-inference.md) |
| Generics, `Protocol`, `@overload`, `ParamSpec`, brands / `NewType` | [references/generics-and-protocols.md](references/generics-and-protocols.md) |
| Narrowing, `TypeIs`, `Literal`, `TypedDict`, `Final`, `cast` | [references/narrowing-and-special.md](references/narrowing-and-special.md) |
| A typed library: schema, codec, or builder whose callers rely on inferred types | [references/builder-dsl.md](references/builder-dsl.md), [templates/result.py](templates/result.py) |
| Dataclasses, enums, `NamedTuple`, which container | [references/dataclasses-and-enums.md](references/dataclasses-and-enums.md) |
| Unions of variants, exhaustive `match`, `assert_never` | [references/illegal-states.md](references/illegal-states.md) |
| pydantic at the edge, `TypeAdapter` for discriminated unions | [references/boundary-validation.md](references/boundary-validation.md) |
| New project, `uv`, `pyproject.toml`, `src` layout | [references/uv-and-project.md](references/uv-and-project.md) |
| `ruff` rules and CI use | [references/ruff.md](references/ruff.md) |
| `mypy` strict config, untyped imports, suppressions, pyright | [references/type-checking.md](references/type-checking.md) |
| pytest: AAA, fixtures, `parametrize`, `pytest.raises` | [references/pytest.md](references/pytest.md), [templates/example_test.py](templates/example_test.py) |
| Type check as a test: `assert_type`, rejected misuse, the `Any` trap | [references/type-check-as-test.md](references/type-check-as-test.md) |
| Coverage and `hypothesis` | [references/coverage-and-property.md](references/coverage-and-property.md) |
| Exact wording of docs.python.org or a PEP, and which version a feature landed in | [references/standards/docs-and-peps.md](references/standards/docs-and-peps.md) |
| The typing spec and each `typing` construct | [references/standards/typing-spec.md](references/standards/typing-spec.md) |
| Which stdlib module to reach for | [references/standards/stdlib.md](references/standards/stdlib.md) |
| Which tool owns what, and its docs | [references/standards/tooling-index.md](references/standards/tooling-index.md) |
