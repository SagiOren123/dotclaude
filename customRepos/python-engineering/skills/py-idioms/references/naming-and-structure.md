# Naming, layout, and module structure

PEP 8 for names and structure; `ruff` enforces the mechanical parts so this is about the choices `ruff`
can't make for you. Source: PEP 8 (<https://peps.python.org/pep-0008/>).

## Naming (PEP 8)

| Kind | Convention | Example |
|---|---|---|
| Module / package | short `snake_case` | `user_store`, `parsing` |
| Function / variable / method | `snake_case` | `parse_id`, `retry_count` |
| Class / type alias | `PascalCase` | `UserStore`, `RetryPolicy` |
| Constant | `UPPER_SNAKE_CASE` | `MAX_RETRIES`, `DEFAULT_TIMEOUT` |
| Type variable (legacy) | `PascalCase`, short | `T`, `KT`, `VT` |
| "Internal" name | single leading underscore | `_cache`, `_normalize` |

- **Names carry intent.** `retry_count`, not `n`; `is_active`/`has_permission`/`should_retry` for
  booleans. A one-letter name is fine only for a throwaway loop/comprehension variable.
- **Don't shadow builtins** — `id`, `type`, `list`, `dict`, `input`, `filter`. `ruff` (rule `A`) flags it.
- A leading underscore is the *only* privacy signal Python has; respect it. Double-underscore
  name-mangling (`__x`) is for avoiding subclass attribute clashes, not "more private" — rarely what you
  want.

## Module and package layout

- **`src`-layout.** Package under `src/mypkg/`, tests under `tests/`. Importing the *installed* package
  (not the CWD) means the tests exercise what ships. See `py-tooling`.
- **Many small, cohesive modules** over one large one. Organize by feature/domain, not by kind — a
  `users/` package with its models, store, and service, not a top-level `models.py` holding everything.
- **Split by concern before a module sprawls.** For a schema/codec DSL prefer
  `errors` / `result` / `brands` / `primitives` / `objects` / `combinators`, not one `schema.py`.
  Defer to the project's coding-style rule for an actual line limit.
- **Anti-pattern:** extract a 30-line `errors.py` and leave a 400+ line god-file. That is not a split —
  the leftover is the thing that needed cutting. Length is how you notice; family is how you cut.
- **`__init__.py` is the package's public face.** Re-export the **intended public API** there — the
  constructors and types callers need — and keep implementation classes in submodules. Do **not**
  re-export every private `StringSchema` / helper just because it exists.

### Done means navigable

Before calling a package finished, ask:

1. Is every module cut by family, with no god-file left beside the tiny extracted helpers?
2. Can a stranger find `ValidationError` / `Result` / the main constructors in ≤3 files?
3. Does `__all__` list the DSL surface, not the internals?
4. Does the README show one happy-path example (including how to read the output type)?

If any answer is no, split or trim exports before declaring done.

## `__all__` — the export contract

Define `__all__` in a module (and `__init__.py`) that others import from. It is what `from mod import *`
exports, and it documents the public surface — everything else is implementation:

```python
__all__ = ["UserStore", "User", "UserNotFound"]
# not every _InternalHelper and StringSchemaImpl
```

With `mypy`'s `no_implicit_reexport` (part of `--strict`), a name is only re-exported if it is in
`__all__` or imported `as` itself — so `__all__` and your public API stay honest.

## Imports

- **Absolute imports** (`from mypkg.users import User`), not implicit relative ones. Explicit relative
  (`from .store import UserStore`) is acceptable within a package; `ruff`/`isort` groups and orders them.
- **No wildcard imports** (`from x import *`) in application code — they defeat name resolution and
  static analysis.
- Import at module top level; a function-local import is a deliberate tool for breaking an import cycle
  or deferring a heavy/optional dependency, not the default.
- **No work at import time.** Importing a module should *define* things, not *do* them — no network or
  file I/O, no `print`, no heavy computation at module top level. Put executable behavior behind
  functions and guard a script entry point with `if __name__ == "__main__":`. Import-time side effects
  make import order load-bearing and slow every test that touches the module.

## Docstrings and comments

- A docstring states *what and why* for a public module/class/function; the signature's types already
  say the *shape*, so don't repeat them in prose.
- Comment the non-obvious — an invariant, a workaround, a reason — not the mechanics the code already
  shows. A comment that restates the next line is noise.
