---
name: py-tooling
description: Set up a Python project on the modern Astral toolchain — uv, ruff, and mypy --strict, configured in pyproject.toml with a src layout. Use when asked to start or configure a Python project, set up uv/ruff/mypy, write or fix pyproject.toml, choose or tune lint rules, configure strict type checking, replace black/isort/flake8/pip, or lay out packages and tests.
---

# Python Tooling

Produces a project that a fresh checkout can reproduce and CI can gate: `uv sync` builds the exact
environment, `ruff` lints and formats, `mypy --strict` type-checks, `pytest` tests — one tool per job,
one config file.

The rules are in `~/gitClones/dotclaude/customRepos/python-engineering/CLAUDE.md`. The authority behind them is in `~/gitClones/dotclaude/customRepos/python-engineering/skills/py-reference/`. This skill is
how to apply them.

## Start here

1. **`uv` owns the environment.** `uv init`, `uv add`/`uv add --dev`, `uv sync`, `uv run`. The committed
   `uv.lock` makes the environment reproducible; no `pip install` into an ambient venv.
   `references/uv-and-project.md`.
2. **`ruff` is the one lint + format tool.** `ruff check --fix` and `ruff format` replace black, isort,
   flake8, pyupgrade. Configure a deliberate rule selection under `[tool.ruff.lint]`.
   `references/ruff.md`.
3. **`mypy --strict` is the type gate**, configured `strict = true` under `[tool.mypy]` (not passed ad
   hoc), run on **`src` and `tests`**. `pyright`/`basedpyright` strict is the fast editor alternative.
   `references/type-checking.md`.
4. **`pyproject.toml` is the single config surface**, and the package lives under `src/`. One file holds
   `[project]`, `[tool.ruff]`, `[tool.mypy]`, `[tool.pytest.ini_options]`. `references/uv-and-project.md`.
5. **Check `anti-patterns.md`**, then run `checklist.md`.

## The decisions this skill exists to get right

| Question | Answer | Where |
|---|---|---|
| Env + dependencies? | `uv` — `uv add`, `uv sync`, commit `uv.lock` | `references/uv-and-project.md` |
| Lint and format? | `ruff` — one tool; a curated `select` | `references/ruff.md` |
| Type checker + config? | `mypy` `strict = true` in `pyproject.toml`; pyright strict as alt | `references/type-checking.md` |
| Where does config live? | `pyproject.toml`, always | `references/uv-and-project.md` |
| Project layout? | `src/pkg/`, `tests/`, one package per feature | `references/uv-and-project.md` |

## References

| File | Covers |
|---|---|
| `references/uv-and-project.md` | `uv` commands, lockfile discipline, `pyproject.toml` `[project]`, src layout, dependency groups |
| `references/ruff.md` | `ruff check`/`format`, a recommended `[tool.ruff.lint] select`, what it replaces, CI usage |
| `references/type-checking.md` | `[tool.mypy]` strict config, the flags strict omits, missing-imports handling, pyright alt |

## Verify

A fresh clone reaches green with these commands:

```bash
uv sync                 # build the exact environment from uv.lock
uv run ruff check       # lint  (add --fix to auto-fix)
uv run ruff format --check
uv run mypy --strict src tests   # production code AND tests (assert_type lives here)
uv run pytest
```

```toml
# pyproject.toml — the shape these produce
[project]
name = "mypkg"
requires-python = ">=3.12"

[tool.ruff]
line-length = 100

[tool.ruff.lint]
select = ["E", "F", "I", "UP", "B", "SIM", "RUF"]

[tool.mypy]
strict = true
```

If any of those commands isn't clean, the setup isn't done — that is the test. **`mypy` on `src` alone
with failing tests is not green.**
