# Tooling index — uv, ruff, mypy, pyright

The canonical references for the toolchain this package assumes. Each tool owns one job; do not overlap
them. Versions move fast — treat specifics as "as of mid-2026" and confirm against the linked docs.

## What each tool owns

| Tool | Owns | Docs |
|---|---|---|
| **uv** (Astral) | Python install, virtual env, dependency resolution, lockfile, running scripts | <https://docs.astral.sh/uv/> |
| **ruff** (Astral) | Linting **and** formatting (one binary) | <https://docs.astral.sh/ruff/> |
| **mypy** | Static type checking (the strict gate) | <https://mypy.readthedocs.io/> |
| **pyright** / **basedpyright** | Static type checking (fast, editor-native) | <https://microsoft.github.io/pyright/> |
| **pytest** | Test running | <https://docs.pytest.org/> |

`ruff` replaces `black` (format), `isort` (import order), `flake8` + most plugins (lint), and
`pyupgrade`/`autoflake` (fixes). `uv` replaces `pip`, `pip-tools`, `virtualenv`, `pyenv`, and `pipx`.

## uv — the commands that matter

```bash
uv init                 # scaffold pyproject.toml + src layout
uv add <pkg>            # add a dependency, update the lockfile
uv add --dev <pkg>      # dev-only dependency
uv sync                 # make the env match uv.lock exactly
uv run <cmd>            # run inside the project env (uv run pytest)
uvx <tool>              # run a tool in a throwaway env (uvx ruff check)
uv lock                 # regenerate uv.lock
uv python install 3.14  # install a Python version
```

`uv.lock` is committed; the resolved environment is reproducible from it.

## ruff — the commands that matter

```bash
ruff check              # lint
ruff check --fix        # lint and auto-fix
ruff format             # format (black-compatible)
ruff format --check     # verify formatting without writing (CI)
```

Configured under `[tool.ruff]` in `pyproject.toml` — `line-length`, `[tool.ruff.lint] select`/`ignore`.
See `py-tooling/references/ruff.md` for a recommended rule selection.

## mypy `--strict` — what the bundle turns on

`mypy --strict` enables (among others) `disallow_untyped_defs`, `disallow_any_generics`,
`disallow_incomplete_defs`, `check_untyped_defs`, `disallow_untyped_decorators`,
`warn_redundant_casts`, `warn_unused_ignores`, `warn_return_any`, `no_implicit_reexport`, and
`strict_equality`. It is a **bundle**, not "every possible check":

- It does **not** flag every untyped third-party import — pair it with typed stubs or
  `[[tool.mypy.overrides]] ignore_missing_imports` scoped to the offending package.
- Newer opt-ins (e.g. `disallow_any_explicit`) are stricter still and not in the bundle.

Prefer configuring it once under `[tool.mypy]` with `strict = true` rather than passing `--strict` ad
hoc. See `py-tooling/references/type-checking.md`.

## pyright / basedpyright — the fast alternative

Written in TypeScript, very fast, and the engine behind Pylance in VS Code. Strict mode via
`"typeCheckingMode": "strict"` (in `pyrightconfig.json` or `[tool.pyright]`). `basedpyright` is a fork
with stricter defaults and extra rules. Running pyright in the editor and `mypy --strict` in CI is a
common, healthy combination — this package treats **one of them passing in strict mode** as the contract.
