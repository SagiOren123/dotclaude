# uv and project layout

`uv` (Astral) manages the Python version, the virtual environment, dependency resolution, and the
lockfile — one fast tool replacing `pip`, `pip-tools`, `virtualenv`, `pyenv`, and `pipx`. Source:
<https://docs.astral.sh/uv/>. Versions move fast; confirm specifics against the docs.

## The workflow

```bash
uv init --package myproj  # scaffold: pyproject.toml, src/myproj/, .python-version, README (bare `uv init` is flat)
cd myproj
uv add httpx              # add a runtime dependency, update pyproject + uv.lock
uv add --dev pytest mypy ruff   # dev-only dependencies (a dependency group)
uv sync                   # make .venv match uv.lock exactly (run after clone / lock change)
uv run pytest             # run a command inside the project env
uvx ruff check            # run a tool in a throwaway env, no install into the project
uv lock --upgrade         # re-resolve to newer versions within your constraints
uv python install 3.14    # install/pin an interpreter
```

## Lockfile discipline

- **Commit `uv.lock`.** It pins the exact resolved versions and hashes; `uv sync` reproduces the
  environment byte-for-byte on any machine and in CI.
- **`pyproject.toml` holds constraints** (`httpx>=0.27`), **`uv.lock` holds the resolution**. Edit
  constraints via `uv add`/`uv remove`, not by hand-editing the lock.
- `uv sync --locked` in CI fails if the lock is out of date with `pyproject.toml` — a good gate. (`--frozen` skips that check.)

## `pyproject.toml` — the `[project]` core

```toml
[project]
name = "mypkg"
version = "0.1.0"
description = "…"
requires-python = ">=3.12"          # the floor this package assumes
dependencies = [
    "httpx>=0.27",
    "pydantic>=2",
]

[dependency-groups]                  # dev tools, not shipped with the package
dev = ["pytest>=8", "mypy>=1.11", "ruff>=0.6"]

[build-system]
requires = ["hatchling"]
build-backend = "hatchling.build"
```

`requires-python = ">=3.12"` is the floor (PEP 695 generics); bump to `>=3.14` if you depend on deferred
annotations or t-strings.

## `src` layout — and why

```
myproj/
├── pyproject.toml
├── uv.lock
├── src/
│   └── mypkg/
│       ├── __init__.py
│       ├── users/            # a package per feature/domain
│       │   ├── __init__.py
│       │   ├── models.py
│       │   └── store.py
│       └── parsing.py
└── tests/
    ├── test_users.py
    └── test_parsing.py
```

The `src/` layout means the import path resolves to the **installed** package, not files that happen to
sit in the working directory. Tests therefore exercise what actually ships — a flat layout can pass tests
against local files that would fail once packaged. Keep tests **outside** the package, under `tests/`.

## Single config surface

All tool config lives in `pyproject.toml` — `[tool.ruff]`, `[tool.mypy]`,
`[tool.pytest.ini_options]`. No `setup.py`, no `setup.cfg`, no `.flake8`/`.isort.cfg`/`mypy.ini`
scattered around. One file, greppable, versioned.
