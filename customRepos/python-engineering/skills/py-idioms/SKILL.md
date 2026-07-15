---
name: py-idioms
description: Write Python that reads as Python — EAFP with specific exceptions instead of pre-check walls, comprehensions and generators instead of manual accumulation loops, a context manager for every resource, pathlib instead of os.path string surgery, f-strings (and t-strings where a template needs safe processing), match for structural dispatch, and PEP 8 naming with ruff format as the house style. Use when asked to make code more Pythonic, replace a loop with a comprehension, fix exception handling, manage a file/lock/connection, choose between EAFP and LBYL, use match, iterate lazily with a generator, or name and lay out a module.
---

# Python Idioms

Produces code a Python reviewer reads without friction: the exception is specific, the resource is in a
`with`, the transform is a comprehension, the path is a `Path`, and the names follow PEP 8 so `ruff`
never has to argue with you.

The rules are in `../../CLAUDE.md`. The authority behind them is in `../py-reference/`. This skill is
how to apply them.

## Start here

1. **EAFP, and catch the *specific* exception.** Try the operation and handle the precise failure
   (`FileNotFoundError`, `KeyError`) — not a wall of `if` pre-checks that still races, and never a bare
   `except:`/broad `except Exception` that swallows. `references/pythonic.md`.
2. **A comprehension or generator instead of an accumulation loop** — when the body is a map or a filter.
   A generator for anything lazy or large; do not materialize a list you iterate once.
   `references/pythonic.md`.
3. **Every resource lives in a `with`.** Files, locks, connections, `tempfile`. Compose several with
   `contextlib.ExitStack`; write your own with `@contextmanager`. Never a manual `close()` in a
   `finally`. `references/resources-and-flow.md`.
4. **`pathlib.Path`, not `os.path`.** **f-strings** to interpolate; **t-strings** (3.14) when the
   template must be processed safely. **`match`** for structural dispatch over an `isinstance` chain.
   `references/pythonic.md`, `references/resources-and-flow.md`.
5. **PEP 8 names, and let `ruff format` decide layout.** `snake_case`, `PascalCase`, `UPPER_SNAKE`;
   a curated `__all__`; no hand-formatting. `references/naming-and-structure.md`.
6. **Check `anti-patterns.md`**, then run `checklist.md`.

## The decisions this skill exists to get right

| Question | Answer | Where |
|---|---|---|
| Pre-check, or try/except? | EAFP — try it, catch the specific exception | `references/pythonic.md` |
| Loop, comprehension, or generator? | Comprehension for a transform/filter; generator if lazy/large | `references/pythonic.md` |
| How do I hold this resource? | A `with` block; `@contextmanager`/`ExitStack` if you own/compose it | `references/resources-and-flow.md` |
| `os.path` or `pathlib`? | `pathlib.Path` — always | `references/pythonic.md` |
| Chain of `isinstance`? | `match`/`case` on the structure | `references/resources-and-flow.md` |
| What do I name it? | PEP 8; `ruff` enforces the mechanics | `references/naming-and-structure.md` |

## References

| File | Covers |
|---|---|
| `references/pythonic.md` | EAFP vs LBYL, truthiness, comprehensions vs loops, unpacking, f-strings/t-strings, walrus |
| `references/resources-and-flow.md` | Context managers, generators/iterators, `match`, `pathlib`, `functools` helpers |
| `references/naming-and-structure.md` | PEP 8 naming, module/package layout, `__all__`, imports, dunder discipline |

## Verify

`ruff check` and `ruff format --check` clean, and the code reads as intent:

```python
# EAFP, specific exception, context manager, pathlib — four idioms in five lines:
from pathlib import Path

def read_config(path: Path) -> dict[str, str]:
    try:
        return parse(path.read_text(encoding="utf-8"))
    except FileNotFoundError:
        return {}
```

Run `ruff check`. A manual loop that should be a comprehension, a bare `except`, an `os.path` call, or a
non-PEP-8 name shows up here or in review — that is the test.
