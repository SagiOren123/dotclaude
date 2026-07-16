# py-tooling Anti-Patterns

Each is a setup that "works on my machine" and then bites in CI, on a teammate's clone, or six months
later.

## `pip install` into an ambient venv, no lockfile

```bash
python -m venv .venv && pip install httpx pydantic    # ← nothing pins the resolution
```

No lockfile means "reproducible" is a hope. The next `pip install` resolves differently, CI drifts from
local, and a transitive bump breaks a build nobody changed. Use `uv add` + committed `uv.lock`, and
`uv sync` to reproduce.

## Hand-editing the lockfile or committing only `pyproject.toml`

Editing `uv.lock` by hand desyncs it from the resolver; committing `pyproject.toml` without `uv.lock`
throws away the exact resolution. Change dependencies with `uv add`/`uv remove`; commit both files;
gate CI with `uv sync --frozen`.

## black + isort + flake8 + pyupgrade, four tools four configs

```
.flake8   .isort.cfg   pyproject.toml[tool.black]   ...
```

Four tools that overlap, disagree at the edges, and quadruple the config surface and the CI time.
`ruff` does all of it in one binary from one `[tool.ruff]` block. Migrate; delete the rest.

## Config scattered across dotfiles

`setup.cfg`, `mypy.ini`, `.flake8`, `pytest.ini`, `tox.ini` — each a separate place a setting can hide.
Consolidate into `pyproject.toml` (`[tool.*]`). One file to read, grep, and review.

## `strict` skipped "for now"

```toml
[tool.mypy]
ignore_missing_imports = true      # ← global, and no strict
```

A global `ignore_missing_imports` silences real errors alongside the third-party noise, and skipping
strict means `Any` spreads unchecked. Turn on `strict = true`; scope `ignore_missing_imports` to the
specific untyped modules via `[[tool.mypy.overrides]]`.

## Flat layout that tests the working directory, not the package

```
myproj/mypkg/...        # importable because it's just sitting in CWD
myproj/test_*.py
```

Tests pass against local files that may not match what gets packaged (missing `__init__`, data files,
entry points). Use `src/` layout so imports resolve to the installed package and tests exercise what
ships.

## Bare `# type: ignore` / blanket `# ruff: noqa`

```python
result = thing()   # type: ignore        # ← hides this error and every future one on the line
```

Suppressing without a code is a permanent blind spot. Use `# type: ignore[code]` and
`# noqa: RULE` with the specific code and a reason; `--strict`'s `warn_unused_ignores` then cleans them
up automatically when they're no longer needed.

## Type-checking only `src`, skipping tests

```bash
uv run mypy --strict src     # ← assert_type pins and typed tests never run
uv run pytest                # runtime green; type layer in tests still broken
```

The type gate is **`mypy --strict src tests`**. Type-level tests live under `tests/`; leaving them out of
mypy means a false green. `src` clean + `tests` dirty is not done.
