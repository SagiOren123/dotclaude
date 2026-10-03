# Context and futures

## Scoped values instead of `ThreadLocal`

Source: JEP 506 (Scoped Values, **final** in Java 25).

`ThreadLocal` was how you passed a request ID or a principal down a call chain without threading it
through every signature. It has three problems, and virtual threads make the third one fatal: the
value is mutable from anywhere, it lives until you remember to `remove()` it (a leak in a pooled
thread), and there is now one copy per *task* rather than per pooled thread — a million of them.

A scoped value is immutable, and its lifetime is a bounded dynamic scope:

```java
public static final ScopedValue<User> CURRENT_USER = ScopedValue.newInstance();

ScopedValue.where(CURRENT_USER, user)
        .run(() -> handleRequest(order));       // CURRENT_USER is set for exactly this call tree

// Anywhere below, without a parameter:
User user = CURRENT_USER.get();                  // throws NoSuchElementException if unbound
```

The binding is undone when `run` returns — there is nothing to leak and nothing to `remove()`. It is
inherited by threads the scope forks, and it cannot be reassigned from underneath you, so the value a
callee sees is the value the caller bound.

Use it for genuinely ambient context — the principal, a request ID, a tenant. A *parameter* is still
the right answer for anything the callee's contract actually depends on.

## `CompletableFuture`

With virtual threads, the reason to reach for `CompletableFuture` has narrowed. Blocking a virtual
thread is cheap, so plain sequential code inside a task is usually clearer than a chain of callbacks.
It still earns its place for **composition**: fan out, combine, and time out.

```java
CompletableFuture<Order>    order    = supplyAsync(() -> orders.find(id), executor);
CompletableFuture<Customer> customer = supplyAsync(() -> customers.find(customerId), executor);

OrderView view = order
        .thenCombine(customer, OrderView::of)
        .orTimeout(2, TimeUnit.SECONDS)
        .join();
```

Always pass your own executor. The no-arg `supplyAsync` runs on the common ForkJoinPool, which is
sized for CPU work and shared with every parallel stream in the JVM — one blocking call there starves
everything else.

### Timeouts

`orTimeout` completes the future exceptionally after a deadline; `completeOnTimeout` completes it with
a fallback value:

```java
.orTimeout(2, TimeUnit.SECONDS)                       // TimeoutException
.completeOnTimeout(Order.EMPTY, 2, TimeUnit.SECONDS)  // a default instead
```

A future with no timeout is a hang waiting for a slow dependency.

### `join` vs `get`

`join` throws the unchecked `CompletionException`; `get` throws checked `ExecutionException` **and**
`InterruptedException`. Prefer `join` in a chain, and handle the failure explicitly:

```java
future.exceptionally(ex -> {
    log.warn("lookup failed, falling back", ex);
    return Order.EMPTY;
});
```

`exceptionally` receives a `CompletionException` wrapping the real cause — unwrap with `getCause()`
before you match on the type.

### Cancellation does not propagate

`future.cancel(true)` on a `CompletableFuture` does **not** interrupt the thread running the task — the
`mayInterruptIfRunning` flag is ignored. It completes the future exceptionally and leaves the work
running. When you need real cancellation, hold the `Future` from the `ExecutorService` and cancel that.

## What to use for fan-out today

Structured concurrency (`StructuredTaskScope`) is the API designed for this — a parent task that forks
children, and where a child's failure cancels its siblings. It is **preview** on Java 25 (JEP 505,
fifth preview) and on 26 (JEP 525, sixth), so it cannot go into a shipped class file.

Until it is final, fan-out is an executor plus `invokeAll`:

```java
try (var executor = Executors.newVirtualThreadPerTaskExecutor()) {
    List<Future<Result>> futures = executor.invokeAll(tasks);   // waits for all
    for (Future<Result> f : futures) {
        results.add(f.get());                                   // throws the first failure
    }
}
```

`invokeAll` waits for every task, including the ones whose results you will discard because a sibling
failed. That is precisely the shortcoming structured concurrency exists to fix — worth knowing, and
worth adopting the day it goes final.
