---
name: static-hotpath-audit-v2
description: >-
  Static audit for likely-hot cost shapes (claim + concrete waste). Typed
  invocation only — not a runtime profiler, not sniff, not verify-this.
disable-model-invocation: true
argument-hint: "[surface | path | omit for current diff]"
---

# Static hotpath audit v2

A **claim-gated** static audit: every finding names a hot surface and a concrete wrong cost, then the smallest cut. Empty is a success.

**Blast radius:** none — report only; no edits, installs, pushes, or network writes.

**Forks:** none mechanical. Scope follows the rules below. If the user asks for a whole-repo sweep with no surface, stop (escape hatch) rather than invent one.

**Invocation assumption (on spec):** user-invoked — pay cognitive load, not always-on context. Flip only if another skill must reach this one.

## Neighbours

| Need | Skill |
|---|---|
| Dead code / ceremony | `sniff-detective` |
| Prove a speedup | `verify-this` |
| React / CSS craft | `react-performance` / `css-performance` |
| Variant bake-off | `benchmark-optimization-loop` |

## When not to use

Abstain when the ask is measure/profile, clean waste/ceremony, or “make it faster” with no code surface and no diff. Point at the neighbour.

## 1. Pin scope

- Argument names a surface or path → that is scope.
- Else: `git diff` vs merge-base with the default branch (include unstaged). List changed files.
- Whole-repo / “everything” with no surface → escape hatch.

**Done when** you can name the scope in one line (surface, file list, or stopped).

## 2. Map hot surfaces

Inside scope only, list surfaces that can carry a **claim**:

- named by the user, or
- reachable from a request/RPC/CLI/worker/batch entrypoint you can name, or
- a loop/batch bound to input size / cardinality / per-event work, or
- already marked hot in-repo (comment, bench, profile note)

Entrypoint hints: [reference.md](reference.md).

**Done when** the hot-surface list is written, or you stop (none in scope).

## 3. Discover inside surfaces

Walk only those surfaces. Candidate = location + cost class from [reference.md](reference.md) + draft claim `runs on <surface> because <evidence>`.

Prefer the cheaper form **already used in the module family**. If none exists, park under Measure next — do not invent a new abstraction.

**Done when** every candidate has location, class, and draft claim (list may be empty).

## 4. Apply the bar

A candidate **survives** only when both are true:

1. The claim’s evidence is one of the allowed forms in step 2 (not “public”, “util”, or “many callers” alone).
2. The wrong cost is named and matches its class in [reference.md](reference.md).

Drop the rest. Cap survivors at **seven**; keep the highest ranks.

**Done when** every survivor passes both gates, count ≤ 7.

## 5. Rank and report

Ranks (highest first): **P0** correctness-adjacent stall/unbounded/race-visible · **P1** algorithmic / N+1 · **P2** churn on a claimed hot path with an in-family cheaper form.

```markdown
# Static hotpath audit: <scope>

**Verdict:** clean | <n> findings on <surfaces>
**Hot surfaces:** …
**Covered / skipped:** …

## Findings
### P0|P1|P2 — `path:line`
- **Claim:** runs on … because …
- **Wrong cost:** …
- **Smallest cut:** … (describe only)

## Keep
- … (looks costly; left alone — why)

## Measure next
- … (at most one verify-this / profile target) | none
```

**Done when** the report matches the template; Keep and Measure next are present (may be empty/none); no file was edited.

## Escape hatch

Abandon and say so when: no hot surface in scope; user demanded whole-repo with no surface; scope is generated/vendored/opaque; or git/merge-base cannot be resolved for a diff-scoped run.

## Rules on the record

All load-bearing rules are **approved speculation** from the “high bar static opt” design pass (no failing transcript yet). Revisit first when the skill pads findings or skips real hot costs.
