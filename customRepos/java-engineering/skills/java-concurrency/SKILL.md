---
name: java-concurrency
description: Write concurrent Java to a consistent standard — virtual threads for blocking I/O and platform threads for CPU-bound work, one virtual thread per task instead of a pool, scoped values instead of ThreadLocal, correct guarding of shared mutable state, and disciplined interrupt handling. Use when asked to add threading, run work in parallel, use an executor or CompletableFuture, adopt virtual threads, diagnose a race, a deadlock, or thread pinning, or decide how to pass context across threads.
---

# Java Concurrency

Produces concurrency whose failure modes you can name: tasks that are cheap to block, state that is
guarded or immutable rather than hopefully-fine, and cancellation that actually cancels.

The rules are in `~/gitClones/dotclaude/customRepos/java-engineering/CLAUDE.md`. This skill is how to apply them.

## Start here

1. **Match the thread to the work.** Blocking I/O gets a virtual thread; CPU-bound work gets a
   platform thread from a pool sized to the cores. Getting this backwards is the whole game.
   `references/virtual-threads.md`.
2. **One virtual thread per task, never a pool of them.** A virtual thread costs about a kilobyte and
   is built to be blocked. Pooling them reintroduces the scarcity the pool existed to manage.
   `references/virtual-threads.md`.
3. **Guard shared mutable state, or remove it.** Immutable, confined to one thread, a concurrent
   collection, or under a lock — pick one on purpose. `references/shared-state.md`.
4. **Let interruption travel.** `InterruptedException` means someone is cancelling you: propagate it,
   or restore the flag. Swallowing it turns a shutdown into a hang. `references/shared-state.md`.
5. **Check `anti-patterns.md`**, then run `checklist.md`.

## Two pieces of standard advice that are now wrong

The internet's virtual-thread guidance predates the JDK you are on. Both of these were true, and are
not any more:

| You will read | The truth on Java 25 |
|---|---|
| "`synchronized` pins a virtual thread — replace it with `ReentrantLock`" | **Obsolete.** JEP 491 (Java 24) rewrote the JVM's monitors so a virtual thread that blocks in `synchronized` releases its carrier. Native frames and class initializers still pin; `synchronized` does not. |
| "Use structured concurrency (`StructuredTaskScope`) for fan-out" | **Not shippable.** It is still a *preview* API on 25 (JEP 505, fifth preview; JEP 525 in 26 is the sixth). Preview code needs `--enable-preview` and will not load on another JDK. Use an executor. |

## References

| File | Covers |
|---|---|
| `references/virtual-threads.md` | When they help and when they do not, per-task executors, what still pins, sizing platform pools |
| `references/shared-state.md` | Guarding state, `volatile` vs atomic vs lock, concurrent collections, interrupts, deadlock |
| `references/context-and-futures.md` | Scoped values vs `ThreadLocal`, `CompletableFuture` composition, timeouts, cancellation |

## The three most often broken

**Virtual threads for CPU-bound work.** A virtual thread's advantage is that blocking it is free. CPU
work never blocks — it just occupies a carrier thread, so you get the same core count with more
scheduling overhead and a harder stack to read. Parallel computation belongs on a bounded platform
pool. `references/virtual-threads.md`.

**A pool of virtual threads.** `newFixedThreadPool(200, virtualThreadFactory)` caps you at 200
concurrent tasks to ration a resource that is not scarce. Use
`Executors.newVirtualThreadPerTaskExecutor()`, and bound concurrency at the thing that genuinely is
limited — a `Semaphore` around the downstream service, or the connection pool itself.
`references/virtual-threads.md`.

**A swallowed `InterruptedException`.** `catch (InterruptedException e) {}` — or the `catch (Exception
e)` that quietly absorbs it — discards the only signal cancellation ever sends. The task keeps
running, `shutdownNow()` returns having achieved nothing, and the JVM will not exit. Rethrow, or
restore the flag with `Thread.currentThread().interrupt()`. `references/shared-state.md`.

## Verify

```bash
./mvnw -q test

# Inspect each: is the work CPU-bound (a pool is right) or blocking (a virtual thread is)?
grep -rn "newFixedThreadPool\|newCachedThreadPool" src/main --include=*.java
# Each of these must rethrow or re-interrupt:
grep -rn -A2 "catch (InterruptedException" src/main --include=*.java

# What still pins a carrier (native frames, class initializers) under real load:
java -Djdk.tracePinnedThreads=full -jar target/app.jar
```

Concurrency is done when: every blocking task runs on a virtual thread and every CPU-bound one on a
bounded platform pool, no virtual thread is pooled, every piece of shared mutable state names its
guard, and every `InterruptedException` either propagates or restores the flag.
