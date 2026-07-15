---
name: py-reference
description: Canonical reference for the Python language, its type system, and its standard toolchain — docs.python.org, the load-bearing PEPs (8, 484/526/544/585/604/612/646/647/675/695, 649/749/750), the typing specification, the standard library modules worth reaching for first, and the option references for uv/ruff/mypy/pyright. This is a lookup surface cited by the other Python skills rather than a workflow. Use when you need the exact, authoritative wording of a Python rule: what a PEP specifies, how a typing construct behaves, which stdlib module owns a job, or what a tool's option does.
---

# Python Standards Reference

The rules are in `../../CLAUDE.md`. This is the shared foundation for `py-idioms`, `py-typing`,
`py-data-modeling`, `py-tooling`, and `py-testing`. Those skills duplicate the short checklist they
need; this is where the full text and the source citations live.

## Reference files

| File | Covers |
|---|---|
| [`references/docs-and-peps.md`](references/docs-and-peps.md) | docs.python.org and the load-bearing PEPs — which document is authoritative for what, and the version each feature landed in |
| [`references/typing-spec.md`](references/typing-spec.md) | The typing specification and the `typing` constructs — annotations, generics, `Protocol`, `TypedDict`, `Literal`, narrowing helpers |
| [`references/stdlib.md`](references/stdlib.md) | The standard-library modules worth reaching for first: `pathlib`, `dataclasses`, `enum`, `itertools`, `functools`, `contextlib`, `collections` |
| [`references/tooling-index.md`](references/tooling-index.md) | `uv`, `ruff`, `mypy`, `pyright` — the canonical option/command references, and what each tool owns |

## The sources, and what each is authoritative for

They overlap but do not conflict, because each owns a different question.

**docs.python.org** (the Language Reference, the Library Reference, and *What's New*) is authoritative
for *language and stdlib behavior* — what a statement means, what a module does, what version a feature
shipped in. When behavior is in question, the docs and the interpreter win.

**The PEPs** (peps.python.org) are authoritative for *the rationale and the exact specification* of a
feature — why it exists and what precisely it guarantees. A `Final` PEP is the spec; cite it for the
"what," and the *What's New* page for "which version."

**The typing specification** (typing.python.org/en/latest/spec) is authoritative for *the static type
system* — the rules a type checker must follow. It supersedes the older per-PEP prose as the single
consolidated reference for how types behave; cite it over memory for anything about assignability,
variance, or narrowing.

## Three things people state wrong from memory

**`from __future__ import annotations` is no longer needed on 3.14+.** PEP 649/749 make annotations
deferred by default, so forward references resolve without stringizing. Adding the `__future__` import on
3.14+ opts back into *string* annotations and changes what `typing.get_type_hints` and runtime
inspectors see — the opposite of harmless. See [`references/docs-and-peps.md`](references/docs-and-peps.md).

**PEP 695 does not deprecate the old `TypeVar`.** `class Box[T]` (3.12+) is the modern syntax and scopes
the type parameter correctly, but `T = TypeVar("T")` remains valid and is how you support a <3.12 floor.
Both check. See [`references/typing-spec.md`](references/typing-spec.md).

**`strict` is not one switch that means "all checks."** `mypy --strict` is a *bundle* of flags, and it
still omits some (e.g. it does not make every module's untyped import an error you have addressed). Know
what the bundle contains rather than assuming it covers everything. See
[`references/tooling-index.md`](references/tooling-index.md).

## Verify

A claim in another skill traces here, and a claim here traces to a URL in the file. If a reference cites
a PEP or a docs page, the version and the behavior are checkable against that page — do not describe a
flag, a PEP, or a stdlib function from memory when the reference names its source.
