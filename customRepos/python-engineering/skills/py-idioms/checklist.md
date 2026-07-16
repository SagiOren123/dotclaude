# py-idioms Checklist

- [ ] **Exceptions are specific** — no bare `except:` and no broad `except Exception` that swallows; the happy path isn't buried in pre-checks (EAFP).
- [ ] **`None` tested with `is None`**, not truthiness, wherever `0`/`""`/`[]` could be valid.
- [ ] **Transform/filter loops are comprehensions**; anything lazy or large is a **generator**, not a materialized list.
- [ ] **`enumerate`/`zip(strict=True)`** instead of `range(len(...))` and manual index bookkeeping.
- [ ] **Every resource is in a `with`** (or `ExitStack`/`@contextmanager`) — no manual `close()` in a `finally`.
- [ ] **`pathlib.Path`** for all path work; **f-strings** for interpolation; **t-strings** across a trust boundary (3.14).
- [ ] **`match`** used where the code was an `isinstance` ladder over data shapes.
- [ ] **No mutable default arguments** (`=[]`/`={}`) — use `None` and build inside.
- [ ] **No untrusted input string-built into SQL/HTML/shell** — parameters or a t-string-aware API.
- [ ] **PEP 8 names**, no shadowed builtins, a curated `__all__` (public DSL only — not every impl class), absolute imports, no wildcard imports.
- [ ] **Modules stay navigable** — every `src` file ≤250 lines (`wc -l`); keep splitting the fat file after extracting tiny helpers; stranger finds errors/result/constructors in ≤3 files.
- [ ] **`ruff check` and `ruff format --check` are clean.**
