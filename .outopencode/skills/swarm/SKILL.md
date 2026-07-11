---
name: swarm
description: Fan a large or multi-stack task out across this package's domain agents (react, style, java, spring, k8s) in parallel instead of working through them one at a time. Use when a task spans more than one stack, or splits into many independent slices of the same stack.
---

Most tasks are one lane: implement the ticket, one file at a time, in order. A swarm is for the other case — a task that's really *several* independent lanes (a React form plus a Spring endpoint plus a Kustomize overlay, or twelve unrelated components that all need the same refactor) where working them sequentially just burns turns waiting on work that doesn't depend on each other.

## 1. Decompose into a lane matrix

Before dispatching anything, write down one row per unit of work:

| Unit of work | Agent | Depends on | Parallel-safe? |
|---|---|---|---|
| Add `/orders` endpoint | `spring` | — | yes |
| Add `OrdersTable` component | `react` | `/orders` response shape | no — needs the endpoint's DTO shape first |
| Style the new table | `style` | `OrdersTable` existing | no — needs the component to exist |
| Add HPA for the orders service | `k8s` | — | yes |

A lane is parallel-safe only if it doesn't need something another lane produces. "Depends on" isn't optional bookkeeping — it's what decides the dispatch order in step 3.

## 2. Isolate writes

Two lanes that are logically independent can still collide if they touch the same file. Check the matrix for file overlap before calling anything parallel-safe:

- Different files, no shared interface → safe to run concurrently.
- Same file, or one lane's output is the other's input (a DTO shape, a generated type, a shared config) → serialize them, even if nothing *else* depends on it.

When in doubt, serialize. A wrong "parallel-safe" costs a merge conflict; a wrong "serialize" only costs a little time.

## 3. Dispatch

For the lanes with no unresolved dependencies, invoke the `task` tool once per lane, in the same turn, each targeting the matching agent (`react`, `style`, `java`, `spring`, `k8s`) — this is exactly what opencode's own built-in `general` subagent is documented for: "run multiple units of work in parallel."

Each dispatch is self-contained: give the target agent the specific file paths and requirement for its lane, not the whole conversation history. It doesn't know about the other lanes and doesn't need to — that's what makes the lanes independent in the first place.

Once a lane's dependency clears (e.g. the endpoint lane finishes and its DTO shape is known), dispatch the lane(s) that were waiting on it.

Note: opencode's docs describe the intended pattern here but don't explicitly confirm the runtime executes multiple `task` calls truly concurrently versus batching them within one turn. Either way, a clean lane matrix is what makes the dispatch safe and fast — it costs nothing if execution turns out sequential, and saves real time if it doesn't.

## 4. Merge and verify

Once all lanes report back:

1. List what actually changed, per lane — file paths, not just "done."
2. Check for anything the matrix didn't anticipate: two lanes editing the same file after all, a naming mismatch between the DTO the `spring` lane produced and what the `react` lane assumed.
3. For anything code-facing, route the combined diff through `review++` before considering the swarm complete — a lane matrix catches ordering problems, not correctness ones.

A swarm isn't done when every lane reports success. It's done when the merged result is verified as if one person had written it in order.
