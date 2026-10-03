# Checklist: concurrency

Run before calling the code done.

## Threads

- [ ] Every blocking (I/O-bound) task runs on a virtual thread, one per task
- [ ] Every CPU-bound task runs on a platform pool sized to `availableProcessors()`
- [ ] No virtual threads are pooled (`newFixedThreadPool` with a virtual factory)
- [ ] Every `ExecutorService` is closed — try-with-resources, or an explicit `shutdown()` in a `finally`
- [ ] Concurrency is bounded at the scarce resource (a `Semaphore`, the connection pool), not at the thread count
- [ ] `-Djdk.tracePinnedThreads=full` shows no pinning under load (native frames, class initializers)

## Shared state

- [ ] Every mutable field reachable from two threads names its guard: immutable, confined, concurrent collection, atomic, or lock
- [ ] No `volatile` on anything updated with `++`, `+=`, or a read-modify-write
- [ ] No check-then-act (`containsKey` then `put`) on a concurrent collection — compound methods instead
- [ ] Locks are private objects, never `this`, a string literal, or a boxed constant
- [ ] Multiple locks are acquired in a globally consistent order

## Cancellation

- [ ] Every `InterruptedException` either propagates or calls `Thread.currentThread().interrupt()`
- [ ] No `catch (Exception e)` sits where an `InterruptedException` can reach it
- [ ] Every blocking wait has a timeout

## Context and futures

- [ ] Ambient context uses a `ScopedValue` (final in 25), not a `ThreadLocal`
- [ ] No `ThreadLocal` is used as a per-thread cache of an expensive object
- [ ] Every `CompletableFuture.*Async` passes an explicit executor (never the common ForkJoinPool)
- [ ] Every future has an `orTimeout` or `completeOnTimeout`
- [ ] Nothing relies on `CompletableFuture.cancel(true)` interrupting the running task — it does not

## Shipping

- [ ] No `StructuredTaskScope` on the compile path — it is preview on 25 and cannot be shipped
