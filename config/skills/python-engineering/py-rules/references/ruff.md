# ruff — lint and format

`ruff` (Astral) is a single fast binary that both lints and formats, replacing `black`, `isort`,
`flake8` (and most of its plugins), `pyupgrade`, and `autoflake`. Source:
<https://docs.astral.sh/ruff/>.

## Commands

```bash
ruff check              # lint
ruff check --fix        # lint + apply safe auto-fixes
ruff format             # format (black-compatible output)
ruff format --check     # verify formatting without writing — the CI gate
ruff check --watch      # re-lint on change while developing
```

`ruff format` is the formatter; `ruff check` is the linter. Import sorting lives in the linter (rule
group `I`) and is auto-fixed — that is where `isort` went.

## A recommended rule selection

Ruff has hundreds of rules across many plugin "codes." Start deliberate, not with everything:

```toml
[tool.ruff]
line-length = 99      # PEP 8's ceiling
target-version = "py312"

[tool.ruff.lint]
select = [
    "E", "W",   # pycodestyle (PEP 8)
    "F",        # pyflakes (unused imports/vars, undefined names)
    "I",        # isort (import ordering)
    "UP",       # pyupgrade (modernize syntax — list[int] over List[int], etc.)
    "B",        # flake8-bugbear (likely bugs: mutable defaults, etc.)
    "SIM",      # flake8-simplify (simplifiable constructs)
    "C4",       # flake8-comprehensions
    "RUF",      # ruff's own rules
    "A",        # flake8-builtins (shadowing builtins)
    "PTH",      # flake8-use-pathlib (flag os.path in favor of pathlib)
    "N",        # pep8-naming (N818: an exception name ends in Error)
    "BLE",      # flake8-blind-except (a broad except Exception that swallows)
    "PGH",      # pygrep-hooks (a bare type: ignore or noqa, without a code)
    "G004",     # logging call with an f-string
]
ignore = [
    "E501",     # line length — the formatter handles it; don't double-report
]

[tool.ruff.lint.per-file-ignores]
"tests/**" = ["S101"]   # asserts are fine in tests, if you enable flake8-bandit "S"
```

Notes on the selection:

- **`UP`** modernizes: it flags `typing.List` → `list`, `Optional[X]` → `X | None`, and other
  version-appropriate rewrites — it enforces several typing rules mechanically.
- **`B`** catches the mutable-default-argument bug and other bugbears.
- **`PTH`** nudges `os.path` → `pathlib`, matching the idiom rule.
- Add `"S"` (flake8-bandit) for security linting on a service; add `"D"` (pydocstyle) only if you want
  enforced docstrings. Grow the set as the team agrees, not all at once.

## The formatter is the house style

`ruff format` is opinionated and (like black) largely non-configurable by design — that is the point. Do
not hand-format or fight it; run it on save (an editor action or a PostToolUse hook) and in CI with
`--check`. Formatting arguments end when the formatter decides.

## In CI

```bash
uv run ruff check              # fails on any lint violation
uv run ruff format --check     # fails if anything is unformatted
```

Both are fast enough to run on every commit. `ruff check --fix` and `ruff format` locally; the `--check`
forms gate the pipeline.
