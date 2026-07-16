# Python Engineering

Non-negotiables for any Python code. These apply whether or not a skill is active.

**Scope: the Python language, its type system, and its standard toolchain.** Web frameworks
(FastAPI/Django/Flask) and their request/response typing live in their own packages; this one is
language-core and framework-agnostic — as true in a CLI, a library, a data pipeline, or a service.

## Baseline

- **Python 3.14** (current; released October 2025) recommended; **3.12 is the floor** — that is where
  PEP 695 generics (`type Alias`, `class C[T]`, `def f[T]`) land. Write 3.12+ syntax; gate anything
  newer behind a version note.
- **PEP 649/749 deferred annotations are the default in 3.14.** Forward references just work — **do not
  add `from __future__ import annotations`** on 3.14+ (it changes evaluation semantics and is no longer
  needed). On a 3.12/3.13 floor, the `__future__` import is still the way to get string annotations.
- **`mypy --strict` is the gate, and it is not optional.** The type checker is the test that runs on
  every keystroke. `pyright`/`basedpyright` is the fast editor alternative — fine to run alongside, but
  one of them passing in strict mode is the contract.
- **`Any` is a bug you have not diagnosed yet.** It disables checking for everything it touches and
  spreads silently. At an untyped boundary take the value as a precise type or `object` and **narrow** —
  never let `Any` be the answer. An explicit `Any` needs a comment saying why.
- **`uv` for environments and dependencies, `ruff` for lint and format.** Not `pip` + `venv` +
  `black` + `isort` + `flake8` — one fast tool for each job. All config lives in `pyproject.toml`.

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

## Data modeling

- **Model so illegal states are unrepresentable.** A frozen dataclass or a union of variants beats a bag
  of optional fields that can contradict each other. If a combination must never occur, the type should
  make it impossible — then `match` exhaustively over it.
- **Stdlib-first for internal models:** `@dataclass(frozen=True, slots=True)`, `Enum`/`StrEnum`,
  `NamedTuple`. Frozen by default; mutability is a decision you justify.
- **Validate external data at the boundary.** Untrusted input — an HTTP body, a config file, an env var —
  is parsed and validated **once, at the edge**, with `pydantic` v2, into a trusted internal type. The
  core stays stdlib; `pydantic` does not leak into every function signature.

## Tooling

- **`uv`** manages the environment, the lockfile, and dependency resolution; **`ruff`** is the one lint +
  format tool; **`mypy --strict`** is the type gate **on `src` and `tests`**. **`pytest`** runs the tests.
- **`pyproject.toml` is the single config surface** — `[project]`, `[tool.ruff]`, `[tool.mypy]`,
  `[tool.pytest.ini_options]`. No `setup.py`, no `setup.cfg`, no scattered dotfiles.
- **`src`-layout** (`src/pkg/…`) so tests run against the installed package, not the working directory.

## Modules & navigation

- **Hard cap: no file under `src/` over 250 lines** (`wc -l`). Soft target ~200. Extracting a 30-line
  `errors.py` while leaving a 500-line `schema.py` is **not** done — keep splitting the fat file
  (primitives / objects / combinators / parse).
- **`__init__.py` re-exports the public API only** — constructors and types callers need, not every
  implementation class.
- **README shows one happy-path** including how to read the output type (`Schema[T]` / `assert_type`).

## Typed libraries / DSLs (schema, codec, builder)

When authoring a typed library (not app glue), also satisfy:

1. Precise success type — `Schema[T]` / generic `parse` → `T`, **not** `dict[str, object]` / `Any`
2. Brands for nominal IDs, proven under mypy
3. `Result` (Ok/Err) for expected validation failure — do not throw for bad input
4. Lean public exports + navigable modules (above)
5. Type-level tests next to runtime tests (`assert_type`, brand misuse)

See `skills/py-typing/references/builder-dsl.md`, `skills/py-typing/templates/result.py`, and
`skills/py-idioms/references/naming-and-structure.md`.

## Testing

- **pytest, AAA, one behavior per test**, descriptive names that state the behavior under test. Plain
  `assert`; fixtures for setup; `@pytest.mark.parametrize` instead of copy-pasted cases.
- **The type check is part of the suite.** `mypy --strict src tests` runs in CI next to `pytest` — a
  type regression (including broken `assert_type` pins in tests) fails the build, not a consumer.
  **`src` green with `tests` red is not done.**
- **Never let `Any` void an assertion.** A value that is `Any` satisfies every `assert_type`/`isinstance`
  and tests nothing. Assert against `Any` explicitly where it could leak.

## Where the reasoning lives

Rules above are terse on purpose. The authority and the exact wording behind each:

| Need | Skill |
|---|---|
| Look up the exact standard — docs.python.org, a PEP, the typing spec, a stdlib module | `skills/py-reference/` |
| Pythonic idioms — EAFP, comprehensions, context managers, generators, `pathlib`, `match`, naming | `skills/py-idioms/` |
| Type hints — annotate vs infer, `X \| None`, PEP 695 generics, `Protocol`, brands, builder DSLs | `skills/py-typing/` |
| Data modeling — dataclasses/enums, illegal states unrepresentable, boundary validation with pydantic | `skills/py-data-modeling/` |
| Toolchain — `uv`, `ruff`, `mypy`/`pyright`, `pyproject.toml`, project layout | `skills/py-tooling/` |
| Testing — pytest AAA, `mypy` as part of the suite, `assert_type`, coverage, property tests | `skills/py-testing/` |
