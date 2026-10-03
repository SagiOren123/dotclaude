# Static hotpath audit — patterns

Allowed cost classes and kill list. The skill body owns the bar; this file is the catalogue.

## Allowed cost classes

### P0 — correctness-adjacent cost

- Unbounded queue/buffer/retry on a shared worker or request path
- Blocking / sync I/O (disk, DNS, remote) on an event-loop or pooled-worker hot path
- Shared mutable structure without synchronization on a concurrent hot path (only when the race is visible from the code, not guessed)
- Missing backpressure where producers can outrun consumers on a hot ingest path

### P1 — algorithmic / multiplicative

- Nested loops or repeated scans that are clearly O(n²) (or worse) on input-sized data
- Per-row / per-event remote call or query inside a loop (**N+1**) when a batch/join API already exists nearby or is idiomatic in-repo
- Recomputing a full aggregate or sort on every iteration when a single-pass or incremental form is obvious
- Linear search over a growing collection on a hot path when the repo already keys the same data

### P2 — churn on a proven hot path

- Allocation / copy / clone inside a tight loop where reuse or a tighter structure is already used next door
- Re-parsing or re-serializing the same payload per iteration or per request section
- Building large intermediate strings/collections only to discard or re-copy them on the hot path
- Eager materialization of a large collection when the consumer is streaming/lazy and the codebase already has the lazy form

## Kill list (never findings)

- "Use a Map/Set" or "cache it" without reuse or churn evidence on a hot path
- Micro-allocations outside a tight loop
- Renames, import style, "more idiomatic" with no cost shape
- Extracting a helper "for performance"
- Premature memoization / caching layers
- Whole-program "could be faster" without a surface
- Suggestions that need a new framework, new service, or speculative index with no query shape

## Entrypoint hints (extend for your stacks)

Generic:

- HTTP/RPC handlers, middleware on the request path
- Queue/worker `process`/`handle`/`run` methods
- CLI `run`/`execute` for commands that process bulk input
- Per-frame / per-tick / per-event loops in UI or simulators
- Batch jobs that iterate records/files/events

<!-- USER: add 3–6 entrypoint patterns you actually care about (framework symbols, file globs, or naming). These steer hot-surface mapping when the user does not name a surface. -->

## Language-shaped examples (illustrative, not exhaustive)

| Shape | Typical smell | Smallest cut direction |
|---|---|---|
| Loop + query/HTTP | N+1 | Batch/in-clause / join already in repo |
| `readFile` / `fetch` / ORM get inside handler without async boundary on a sync worker | Stall | Move off hot thread or make non-blocking as neighbours do |
| `JSON.parse` / decode per row after already decoding the envelope | Re-parse | Parse once; pass structured values |
| Build `list` then `list.includes` in a hot loop | Linear scan | Keyed set/map already used nearby |
| String concat in a tight loop | Churn | Builder / join / buffer idiom in-repo |

If the cheaper form is not already present in the module family, prefer **Measure next** over inventing a new abstraction.
