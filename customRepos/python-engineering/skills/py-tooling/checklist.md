# py-tooling Checklist

- [ ] **`uv` manages the env** — dependencies added with `uv add`/`uv add --dev`; **`uv.lock` is committed**; `uv sync` reproduces the environment.
- [ ] **CI runs `uv sync --frozen`** so a stale lock fails the build.
- [ ] **`ruff` is the only lint+format tool** — black/isort/flake8/pyupgrade removed; `[tool.ruff.lint] select` is a deliberate set (at least `E,F,I,UP,B,SIM,RUF`).
- [ ] **`ruff check` and `ruff format --check`** run in CI.
- [ ] **`mypy` configured `strict = true`** under `[tool.mypy]` (not ad-hoc `--strict`); or pyright `typeCheckingMode = "strict"`.
- [ ] **Untyped imports handled per-module** (`[[tool.mypy.overrides]]` / stubs), not a global `ignore_missing_imports`.
- [ ] **All config in `pyproject.toml`** — no `setup.py`/`setup.cfg`/`mypy.ini`/`.flake8`/`pytest.ini`.
- [ ] **`src/` layout**, tests under `tests/`, `requires-python` set to the real floor (`>=3.12`).
- [ ] **A fresh clone goes green** with `uv sync` → `ruff check` → `ruff format --check` → `mypy --strict src tests` → `pytest`.
- [ ] **`mypy` covers tests** — type-level pins (`assert_type`) and test helpers are checked; `src`-only green is not enough.
