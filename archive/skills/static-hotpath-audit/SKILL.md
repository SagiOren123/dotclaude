---
name: static-hotpath-audit
description: >-
  Read-only static hunt for likely-hot waste: algorithmic cost, alloc/churn on
  hot paths, sync I/O on request paths, obvious N+1. Use for static hotpath
  audit, static optimization, hot-path review, or "find cheap wins without a
  profiler". Not for runtime profiling, micro-opts, waste/ceremony (sniff), or
  proving a speedup (verify-this).
---

# Static hotpath audit

A read-only hunt for **likely-hot** cost already visible in the code — then report the smallest cuts.

This is not "make it faster somehow." Every finding needs a **hot-path claim** and a **concrete wrong cost**. No claim → no finding. Prefer an empty report over a padded one.

Requires `git` when scope is a diff. Changes no files.

## You are not the others

| Them | You |
|---|---|
| sniff-detective — dead code, duplication, ceremony | You hunt **runtime cost shapes** on likely hot paths |
| verify-this / control-cli/ui — measure before/after | You **do not** run profilers; you may say "measure next" |
| react-performance / css-performance — stack craft | You are stack-agnostic; defer React/CSS craft to those skills |
| thermo / decision-review — maintainability / decisions | You ignore structure-for-clarity unless it is also a hot cost |
| benchmark-optimization-loop — variant bake-off | You report candidates; you do not implement or race them |

## Bar (both required)

A candidate survives only if **both** hold:

1. **Hot-path claim** — evidence that this code runs on a hot surface (see below), or the user named that surface.
2. **Allowed cost class** — one of the classes in [reference.md](reference.md), with a named wrong cost (not "could be faster").

Kill the candidate when any of these is true:

- No hot-path claim you can defend from the tree (callers, entrypoints, loops over N, batch/job paths)
- Pure micro-opt (micro-allocations outside a tight loop, "use Map", "cache this once" with no reuse/churn evidence)
- Clarity or style preferred over the cheaper form
- Fix needs a redesign the surrounding module does not already support
- Cost is speculative ("might be slow under load") with no shape in the code (unbounded work, sync I/O, repeated parse, N+1, worse asymptotics)

## Hot-path claim

Write the claim as: **runs on \<surface\> because \<evidence\>.**

Allowed evidence (need one):

- User named the surface (handler, job, render path, CLI command)
- Directly reachable from a request/RPC/CLI/entrypoint you can name
- Inside a loop/batch whose bound is input size, cardinality, or per-row/per-event work
- On a path already marked hot by existing comments, benchmarks, or profile notes in-repo
- Changed in the scoped diff **and** maps onto one of the above after reading callers

Not evidence: "public function", "looks important", "in a util file", "called from many places" without saying those places are hot.

Stack-specific entrypoint hints: [reference.md](reference.md).

## Scope

1. Prefer the surface the user named.
2. Else the current change: `git diff` vs merge-base with the default branch (plus unstaged). Map which hunks sit on hot paths; ignore cold hunks.
3. Never silently expand to the whole repo. If the diff has no hot surface, say so and stop.

State in one line what you covered and what you skipped.

## Workflow

1. **Pin scope** — named surface or merge-base diff. List files in play.
2. **Map hot surfaces** — entrypoints, per-item loops, batch/job paths touching the scope. One short list.
3. **Discover** — only inside those surfaces, against allowed cost classes in [reference.md](reference.md).
4. **Kill** — drop anything without a defendable hot-path claim or a concrete wrong cost.
5. **Rank** survivors (below). Cap at **seven** findings; drop the weakest rather than pad.
6. **Report** — format below. Do not edit files. Do not implement fixes.

## Rank

- **P0 — correctness-adjacent cost**: wrong under concurrency/load, unbounded growth, lost backpressure, sync I/O that can stall a shared worker/event loop on a hot path
- **P1 — algorithmic / multiplicative**: worse asymptotics or N+1 / per-row remote work visible in code
- **P2 — churn on a proven hot path**: alloc/copy/parse/format inside a tight loop or per-request hot section with a clear cheaper form already idiomatic in this repo

Do not invent P3. Taste and micro-opts are out of scope.

## Output

```markdown
# Static hotpath audit: <scope>

**Verdict:** <one line: clean | N findings on <surfaces>>
**Hot surfaces:** <bullets, or "none — stopped">
**Covered / skipped:** <one line each>

## Findings
### P0|P1|P2 — `path:line`
- **Hot-path claim:** ...
- **Wrong cost:** ...
- **Smallest cut:** <describe, do not apply>
- **Do not:** <the tempting micro-opt or redesign to avoid>

## Keep
- <looks expensive but left alone, and why>

## Measure next
- <at most one claim worth verify-this / a profiler — or "none">
```

## Escape hatch

- No hot surface in scope → one line, stop.
- No survivors after the bar → **Verdict: clean**, stop. Do not manufacture findings.
- Generated, vendored, or opaque code → name what you skipped; do not guess.

## Done when

- Hot surfaces listed (or explicit stop)
- Every finding has claim + wrong cost + smallest cut + rank
- ≤7 findings; Keep and Measure next present (may be empty/none)
- No edits applied
---

Companion pattern catalogue and anti-patterns: [reference.md](reference.md).
