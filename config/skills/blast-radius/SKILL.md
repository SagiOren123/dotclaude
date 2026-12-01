---
name: blast-radius
description: "Map what a change could break beyond the diff: find its dependents, classify each certain, likely or unlikely, and run the checks that prove the certain and likely ones. Use before or after a signature, data-shape, config-default or dependency change, or when asked 'what could this break?'"
---

# Blast Radius

The diff tells you what changed; it does not tell you what breaks. This skill maps the dependents of a change and proves what it can, by running code, not by reasoning alone.

Readers of the data rather than the symbol (a returned JSON field, a DB column, a wire format, another program reading the same bytes) are the blast-radius lens of the `review` skill.

## Workflow

1. **Name the change surface**: exported symbols, persisted formats, CLI flags, API contracts, timing assumptions. List them explicitly.
2. **Map dependents**: `rg` for each symbol, then `ast-grep` for structural uses text search misses; follow re-exports one more hop than feels necessary.
3. **Classify each dependent**:
   - **certain**: calls the changed surface directly
   - **likely**: consumes a type or format the change touches
   - **unlikely**: shares a module but not the surface
4. **Prove what you can**: for every certain and likely impact, run the exact check that would catch the break: its test, its typecheck, its build, or a one-off command exercising the path. Report real output. Impacts you cannot run a check for are listed as **unverified**, not as safe.
5. **Report**: the surface, the dependent counts by class, per-impact verification with evidence, and the unverified remainder named honestly.

## Rules

- Every claim is certain, likely, unlikely, or unverified, with its reason in the same sentence.
- The report edits no code; a break found this way is fixed as its own change.
