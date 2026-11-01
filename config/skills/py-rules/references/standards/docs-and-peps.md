# docs.python.org and the load-bearing PEPs

The interpreter is the final authority on behavior; the docs describe it; the PEPs specify why. This
lists the documents these rules lean on and what each is good for. Sources are linked inline;
versions are checked against Python 3.14. Python 3.15 (October 2026) is current and not yet
covered here.

## docs.python.org — three references, three jobs

- **The Language Reference** (<https://docs.python.org/3/reference/>) — syntax and execution model: what
  `with`, `match`, `yield`, comprehension scope, and the data model (`__dunder__`) actually mean.
- **The Library Reference** (<https://docs.python.org/3/library/>) — every stdlib module. This is where
  "which tool for this job" is answered — see [`stdlib.md`](stdlib.md).
- **What's New** (<https://docs.python.org/3/whatsnew/>) — the per-version changelog. The **only** place
  to confirm *which version* a feature shipped in. Cite it for every version claim.

## The load-bearing PEPs

Grouped by topic. A PEP is authoritative once its status is **Final** (check the
header at peps.python.org).

### Style and idiom

- **PEP 8** — Style Guide for Python Code (<https://peps.python.org/pep-0008/>). Naming, layout, imports.
  `ruff` enforces the mechanical parts; PEP 8 is the rationale.
- **PEP 20** — The Zen of Python. The taste behind "there should be one obvious way."

### The type system

- **PEP 484** — Type Hints. The foundation; the typing spec now consolidates it.
- **PEP 526** — Variable annotations (`x: int`).
- **PEP 544** — `Protocol` (structural subtyping).
- **PEP 585** — Built-in generics (`list[int]`, `dict[str, int]`) — no more `typing.List`.
- **PEP 604** — `X | Y` union syntax (and `X | None`).
- **PEP 612** — `ParamSpec` (typing decorators/callables that preserve signatures).
- **PEP 646** — Variadic generics (`TypeVarTuple`).
- **PEP 647 / PEP 742** — `TypeGuard` and its successor `TypeIs` (user-defined narrowing).
- **PEP 675** — `LiteralString` (safe-string APIs, injection-resistant signatures).
- **PEP 695** — Type Parameter Syntax (`type Alias`, `class C[T]`, `def f[T]`). **Final, Python 3.12.**
  Does *not* deprecate `TypeVar`; scopes the parameter and infers variance.

### Annotations at runtime (3.14)

- **PEP 649** — Deferred evaluation of annotations using descriptors. **Python 3.14.** Annotations are
  computed lazily, so forward references resolve without stringizing.
- **PEP 749** — The companion that finalizes the model and adds the `annotationlib` module (the
  `VALUE`/`FORWARDREF`/`STRING` formats for inspecting annotations).
- Consequence: **on 3.14+, drop `from __future__ import annotations`** — why, in
  [`../annotations-and-inference.md`](../annotations-and-inference.md).

### Syntax used in idioms

- **PEP 750** — Template strings (`t"..."` → a `Template`). **Python 3.14.** For safe/custom
  interpolation where an f-string would eagerly build an unsafe string.
- **PEP 634–636** — Structural Pattern Matching (`match`/`case`). **Python 3.10.**
- **PEP 572** — Assignment expressions (the walrus `:=`).

## How to cite

State the rule, then the source that owns it: the mechanism from the docs or the PEP, the version from
*What's New*. "PEP 604 gives `X | None`; available since 3.10" — mechanism + version, both checkable.
The full citing checklist is [`../review.md`](../review.md) §6.
