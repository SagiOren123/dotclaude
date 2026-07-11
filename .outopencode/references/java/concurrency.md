# Concurrency, incl. virtual threads

Part of the Java deep dive. Siblings: `api-design.md`, `collections-streams.md`, `errors-nullability.md`, `modern-idioms.md`.

One decision drives everything: **blocking I/O → virtual thread, one per task; CPU-bound work → bounded platform pool sized to `availableProcessors()`.** Virtual threads win because blocking one is free (parking releases the carrier); pooling them (`newFixedThreadPool(200, virtualThreadFactory)`) re-imposes the scarcity they exist to remove. Use `Executors.newVirtualThreadPerTaskExecutor()` and bound concurrency at the resource that's actually scarce — a `Semaphore` sized to the connection pool, not the thread count.

Two widely-repeated pieces of advice are now **wrong on this baseline**:

| Old advice | Java 25 reality |
|---|---|
| "`synchronized` pins a virtual thread" | Obsolete — JEP 491 (Java 24) made monitors virtual-thread-aware. Only native frames and class initializers (`<clinit>`) still pin; find them with `-Djdk.tracePinnedThreads=full`. |
| "Use `StructuredTaskScope` for fan-out" | Still **preview** (JEP 505, 5th preview on 25). Not shippable — use `executor.invokeAll(tasks)` today. |

- **Guard every shared mutable field on purpose** — immutable (first choice), confined-to-one-thread, a concurrent collection (safe *per call*, not per sequence — `computeIfAbsent`/`merge` for atomic check-then-act), an atomic, or a lock. `volatile` makes a write *visible*, not atomic — `count++` under `volatile` is still a race.
- **`InterruptedException` is a cancellation signal, not an error.** Propagate it or `Thread.currentThread().interrupt()` — swallowing it (including via `catch (Exception e)`) is why `shutdownNow()` silently does nothing and the JVM won't exit.
- **Deadlock:** order locks globally (e.g. by ID) when acquiring two at once; never `synchronized` on `this`, a string literal, or `Boolean.TRUE` — lock on a private, unreachable field.
- **Scoped values (JEP 506, final)** replace `ThreadLocal` for ambient context (principal, request ID): immutable, scope-bound (`ScopedValue.where(V, x).run(...)`), nothing to leak or `remove()`. A million virtual threads means a million `ThreadLocal` copies — don't cache per-thread state anymore.
- **`CompletableFuture`** still earns its place for composition (fan-out, combine, timeout) — always pass your own executor, never the no-arg `supplyAsync` (common pool, shared with parallel streams). Always set a timeout (`orTimeout`/`completeOnTimeout`); prefer `join()` + `exceptionally` over `get()`. `future.cancel(true)` does **not** interrupt the running task — hold the `Future` from the executor for real cancellation.
