# py-reference Checklist

Use this when citing a Python standard so the citation is right rather than remembered.

- [ ] **Behavior claim** → traced to docs.python.org (Language/Library Reference or *What's New*), not memory.
- [ ] **"Why it works this way" / exact guarantee** → traced to the specific **PEP** (and its status is `Final`, not `Draft`/`Rejected`).
- [ ] **Static-typing rule** (assignability, variance, narrowing) → traced to the **typing specification** (typing.python.org/en/latest/spec), which supersedes older per-PEP prose.
- [ ] **Version-gated feature** names the version it landed in — PEP 695 generics (3.12), PEP 649/749 deferred annotations (3.14), PEP 750 t-strings (3.14).
- [ ] **`from __future__ import annotations`** is *not* recommended on a 3.14+ baseline — it re-enables string annotations and changes runtime introspection.
- [ ] **Tool option** (`ruff`/`mypy`/`uv`/`pyright`) → traced to that tool's docs, and any "current version" statement is dated.
- [ ] A stdlib recommendation names the **module and the function/class**, not just "use the stdlib."
