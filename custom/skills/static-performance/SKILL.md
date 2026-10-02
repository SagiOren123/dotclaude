---
name: static-performance
description: >-
  High-confidence static performance analysis: material hot-path costs with
  execution evidence, a scaling cost model, and a concrete cheaper form. Use for
  static performance review, optimization audit, or candidates before profiling.
  Not for profilers, benchmarks, sniff/waste, or generic code review.
argument-hint: "[surface | path | omit for current diff]"
---

# Static performance

Identify **material runtime costs sufficiently supported by the code** to deserve investigation or measurement. Prefer no finding over a speculative optimization.

**Blast radius:** none — report only; no file edits, installs, pushes, or network writes.

**Forks:** none. Scope and the finding bar are mechanical below. Unknown magnitude → **Measure next**, not a finding (AFK: do not invent traffic numbers or ask).

**Escape hatch:** abandon and say so when no relevant runtime surface can be established, the inspected paths have no defensible findings, or the ask is profiling / benchmarking / generic review (hand to a neighbour).

## Neighbours

| Need | Skill |
|---|---|
| Dead code / ceremony | `sniff-detective` |
| Prove a speedup | `verify-this` |
| Run / compare benches | `benchmark` / `benchmark-optimization-loop` |

## When not to use

Abstain when the ask is measure/profile, clean waste, or “make it faster” with no surface and no diff.

## Bar

Every finding establishes all three; otherwise drop it.

1. **Execution evidence** — why this code runs on a relevant runtime path.
2. **Cost model** — resource consumed and how cost scales (name CPU / memory / I/O / network / DB / serialization / contention / event-loop / growth, plus a scaling factor such as `O(E × N log N)` or `N × round-trip`).
3. **Opportunity** — a materially cheaper strategy the repo already supports, or a minimal move that does not invent architecture.

Internal spine: path → why it runs → what it costs → how it scales → why expensive → concrete cheaper form.

### Evidence

**Strong (need one):** user named the path slow; in-repo bench/profile/metric/note; reachable from request/RPC/worker/CLI/render/event/batch; loop bound to input/cardinality; once per request/event/record; lifetime grows with workload.

**Weak alone (insufficient):** public API, important-sounding name, large file, “called a lot” without hot callers, “looks inefficient,” fashionable structure, faster library ad.

### Proof tier

- **Proven from code** / **Strongly supported** → may be findings.
- **Requires measurement** → **Measure next** only.

### Opportunity

Prefer the smallest credible change (batch existing API, move parse out of loop, reuse in-family index). New cache/framework/service/data model → Measure next unless the repo already has that approach.

## Scope

Narrowest first: user-named surface → named files/functions → current diff (+ callers) → whole repo **only** when the user explicitly asked.

Diff path: `git diff` (vs merge-base with default branch, include unstaged) → changed behavior → callers → hot surfaces → inspect only those. Cold change → report that and stop.

**Done when** scope is one line (surface, file list, whole-repo-by-request, or stopped).

## Workflow

### 1. Workload

What operation, who invokes it, what grows. Infer only what the repo establishes.

**Done when** workload is stated in ≤3 bullets, or hatch (no surface).

### 2. Map surfaces

Handlers, workers, jobs, CLI, render/event loops, DB/serdes boundaries touching scope. Hints and shapes: [REFERENCE.md](REFERENCE.md).

**Done when** runtime-surface list is written (may be empty → hatch).

### 3. Candidates

Search cost shapes in [REFERENCE.md](REFERENCE.md) on those surfaces only — algorithmic, multiplicative, I/O, data movement, alloc/churn, serdes, concurrency, growth. For each draft: location + execution + cost + scaling + opportunity.

Build a cost map **only for candidates you still hold** after a first pass (not for the whole tree).

**Done when** every remaining candidate has the five fields (list may be empty).

### 4. Challenge

Kill if cold, bounded trivial, already batched, required, immaterial, alternative not cheaper, or repo lacks the cheaper form. Keep rejects for the report.

**Done when** every draft is finding, rejected, or Measure next.

### 5. Rank and report

**P0** — unbounded growth, missing backpressure, blocking shared workers / event-loop, starvation, retry amplification, severe concurrency/resource hazard.  
**P1** — O(n²)+, N+1, repeated full aggregate/sort, multiplicative remote work, excessive data movement.  
**P2** — material hot-path churn/copy/parse (needs strong hot evidence).  
No P3. Cap **7** findings; prefer fewer.

```markdown
# Static performance analysis: <scope>

**Verdict:** clean | <n> findings
**Scope:** …
**Runtime surfaces:** …

## Findings

### P0|P1|P2 — `path:line`
- **Execution:** …
- **Cost:** …
- **Scaling:** …
- **Evidence:** …
- **Opportunity:** …
- **Smallest change:** …
- **Confidence:** high | medium

## Rejected candidates
- `path` — why not strong enough

## Measure next
- hypotheses that need runtime data (or none)

## Coverage
- **Inspected:** …
- **Skipped:** …
- **Reason:** …
```

**Done when** the report matches the template; no files edited.

## Final gate (each finding)

Before reporting: know why it executes, what resource, how it scales, material enough, visible from source, credible cheaper form without speculative architecture, not “feels slow,” not a micro-opt. Any miss → drop or Measure next.
