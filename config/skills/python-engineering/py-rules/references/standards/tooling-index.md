# Tooling index — uv, ruff, mypy, pyright

The canonical references for the toolchain these rules assume. Each tool owns one job; do not overlap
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

Commands, config, and the strict bundle for each: [`../uv-and-project.md`](../uv-and-project.md),
[`../ruff.md`](../ruff.md), [`../type-checking.md`](../type-checking.md), [`../pytest.md`](../pytest.md).
