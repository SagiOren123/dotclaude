# Tooling Setup

Correctness should not depend on model recall. The `py-rules` skill keeps the judgement in prose; `ruff` and `mypy` enforce the rest mechanically, using the project's own `pyproject.toml`.

## Install

```bash
sudo pacman -S uv jq
# Per project, which puts ruff and mypy in its .venv:
uv add --dev mypy pytest ruff
```

## The Claude Code hook

`hooks/ruff-mypy-hook` fires whenever Claude writes or edits a `.py` file. It finds the nearest `pyproject.toml` above the file, then runs, from that directory and with the tools in its `.venv`, `ruff format --check`, `ruff check`, and `mypy`. On findings, it writes them to stderr and exits 2, which feeds them back to Claude.

`sync.sh` does not wire it. To enable it, copy the `hooks` block from `hooks/settings.json` into `.claude/settings.json` (project) or `~/.claude/settings.json` (global); its path already points at this repo.

Things to know:

- It checks the whole project, not just the edited file. mypy's cache keeps reruns short; the first run on a large project takes seconds, hence the 120 s timeout. Wire it per project rather than globally if that is too slow.
- It never installs anything: with no `ruff` in `<project>/.venv/bin` it prints a note to you and exits 69, so run `uv sync`. A uv workspace member without its own `.venv` gets that note too.
- mypy runs only when `[tool.mypy]` sets `files`, as `templates/tools.toml` does; a bare `mypy` without it is a usage error.
- Claude Code passes tool input as JSON on stdin; the hook reads `.tool_input.file_path` with `jq`.
- Lints come from the project. One without `[tool.ruff]` gets ruff's defaults only.

Test it without wiring anything, from the root of a project:

```bash
hook=~/gitclones/dotclaude/config/skills/py-rules/tooling/hooks/ruff-mypy-hook
printf '{"tool_input":{"file_path":"%s"}}' "$PWD/src/<pkg>/__init__.py" | "$hook"
echo "exit=$?"
```

`ruff-mypy-hook --help` lists the exit codes.
