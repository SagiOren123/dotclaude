# Static hotpath audit v2 — catalogue

Cost classes and entrypoint hints. The skill body owns the bar; load this in steps 2–4.

## Cost classes

### P0 — correctness-adjacent

- Unbounded queue/buffer/retry on a shared worker or request path
- Blocking / sync I/O on an event-loop or pooled-worker hot path
- Shared mutable structure on a concurrent hot path when the race is visible in code
- Missing backpressure on a hot ingest path

### P1 — algorithmic / multiplicative

- Nested loops / repeated scans clearly worse than linear on input-sized data
- Per-row remote call or query in a loop (N+1) when batch/join already exists nearby or is idiomatic in-repo
- Full re-aggregate or re-sort each iteration when a single-pass form is obvious
- Linear search over a growing collection on a hot path when the repo already keys the same data

### P2 — churn (needs claimed hot path + in-family cheaper form)

- Alloc / copy / clone in a tight loop where neighbours reuse or tighten
- Re-parse / re-serialize the same payload per iteration or per-request section
- Large intermediates built only to discard or re-copy on the hot path
- Eager materialization when the consumer is streaming/lazy and the lazy form already exists nearby

## Outside the bar (leave for Keep or drop)

Anything without a claim, without a named wrong cost, or whose fix is a new cache/framework/service/index the module family does not already use. Style and micro-allocs off the hot path stay out.

## Entrypoint hints

Generic: HTTP/RPC handlers and request middleware; queue/worker `process`/`handle`/`run`; bulk CLI `run`/`execute`; per-frame/tick/event loops; batch jobs over records/files/events.

Stack-specific (fill in):

<!-- Add 3–6 framework symbols, globs, or names you care about. -->

## Shape → cut direction

| Shape | Cost | Cut toward |
|---|---|---|
| Loop + query/HTTP | N+1 | In-repo batch/join |
| Sync I/O on shared worker | Stall | Non-blocking / off-thread as neighbours |
| Decode per row after envelope decode | Re-parse | Parse once |
| `list.includes` in hot loop | Linear scan | In-family keyed set/map |
| String concat in tight loop | Churn | In-repo builder/join/buffer |
