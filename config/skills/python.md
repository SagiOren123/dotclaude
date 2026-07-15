# Python

The Python language, type system, and standard toolchain to a consistent standard — Pythonic idioms (EAFP, comprehensions, context managers, `pathlib`, `match`), strict typing that passes `mypy --strict`, illegal-states-unrepresentable data modeling, the `uv`/`ruff` toolchain, and pytest with the type check run as part of the suite (docs.python.org, the typing spec, the load-bearing PEPs, Astral tooling).

Distinct from [languages.md](languages.md), which tracks broad multi-language pattern skills, and from [backend.md](backend.md), which tracks service/API skills; this is the dedicated Python language package. Web-framework typing (FastAPI/Django/Flask) would live in its own package, not here.

Source package: `customRepos/python-engineering/` — a locally authored, self-contained package with its own `CLAUDE.md`. The always-on rules in `customRepos/python-engineering/CLAUDE.md` are **not** installed into `~/.claude/rules/`; they apply within the package and wherever a project copies them.

| # | Skill | Why | Source | Path | Status |
|---|---|---|---|---|---|
| 1 | py-reference | Canonical lookup surface — docs.python.org, the load-bearing PEPs, the typing spec, the reach-for-first stdlib, and the uv/ruff/mypy/pyright option references. Cited by the other five instead of duplicating source text | python-engineering | `customRepos/python-engineering/skills/py-reference/` | installed |
| 2 | py-idioms | EAFP with specific exceptions, comprehensions/generators over accumulation loops, a context manager for every resource, `pathlib` over `os.path`, f-strings/t-strings, `match`, and PEP 8 naming with `ruff format` as the house style | python-engineering | `customRepos/python-engineering/skills/py-idioms/` | installed |
| 3 | py-typing | Annotate at boundaries / infer locals, `object`+narrow not `Any` at edges, `X \| None`, PEP 695 generics and `Protocol`, narrowing (`isinstance`/`match`/`TypeIs`), `TypedDict`/`Literal`/`Final` — passing `mypy --strict` | python-engineering | `customRepos/python-engineering/skills/py-typing/` | installed |
| 4 | py-data-modeling | Frozen slotted dataclasses, `Enum`/`StrEnum`/`NamedTuple`, unions of variants + exhaustive `match`/`assert_never` so illegal states are unrepresentable, and pydantic v2 validation only at untrusted boundaries | python-engineering | `customRepos/python-engineering/skills/py-data-modeling/` | installed |
| 5 | py-tooling | The Astral toolchain — `uv` for env/deps/lockfile, `ruff` as the one lint+format tool, `mypy --strict` (or pyright strict) as the type gate, all in `pyproject.toml` with a `src` layout | python-engineering | `customRepos/python-engineering/skills/py-tooling/` | installed |
| 6 | py-testing | pytest AAA with parametrize/fixtures/`pytest.raises`, the type check (`mypy --strict`) run as part of the suite with `assert_type`, the `Any`-trap that voids a type test, coverage as a floor, and `hypothesis` property tests | python-engineering | `customRepos/python-engineering/skills/py-testing/` | installed |
