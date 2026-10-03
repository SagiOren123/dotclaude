# Anti-patterns: concurrency

Bugs that pass code review, pass their tests, and fail under load.

## A pool of virtual threads

```java
ExecutorService executor =
        Executors.newFixedThreadPool(200, Thread.ofVirtual().factory());
```

A pool exists to ration a scarce, expensive resource. Virtual threads are neither. This caps you at
200 concurrent tasks, and the cap buys nothing — you have kept every cost of the pool and discarded
the reason for it.

```java
ExecutorService executor = Executors.newVirtualThreadPerTaskExecutor();
```

If you needed the 200 to protect a downstream service, put it *there* — a `Semaphore(200)` around the
call, or the connection pool's own limit — where it names the resource being protected.

## Virtual threads for CPU-bound work

```java
try (var executor = Executors.newVirtualThreadPerTaskExecutor()) {
    for (var image : images) {
        executor.submit(() -> resize(image));      // pure CPU: never blocks
    }
}
```

Ten thousand virtual threads doing CPU work still run on the same handful of carriers. You have added
scheduling overhead and a confusing stack trace to a computation that was already core-bound. Use a
platform pool sized to `availableProcessors()`.

## Rewriting `synchronized` as `ReentrantLock` "for virtual threads"

```java
// The blog post said synchronized pins the carrier.
private final ReentrantLock lock = new ReentrantLock();
lock.lock();
try { ... } finally { lock.unlock(); }
```

It did, until Java 24. **JEP 491 fixed it**: a virtual thread that blocks in a `synchronized` block now
releases its carrier. On this baseline the rewrite adds a field, a `try`/`finally`, and a chance to
forget `unlock()`, in exchange for nothing.

`ReentrantLock` is still the right tool when you want `tryLock`, a timeout, or fairness. It is no
longer a virtual-thread workaround.

## The swallowed interrupt

```java
try {
    queue.take();
} catch (InterruptedException e) {
    // ignore
}
```

The interrupt flag was cleared when the exception was thrown, and you have now discarded the only copy
of the signal. The task keeps running, `shutdownNow()` reports success while achieving nothing, and a
JVM that should be exiting hangs.

```java
} catch (InterruptedException e) {
    Thread.currentThread().interrupt();
    return;
}
```

The same bug hides inside `catch (Exception e)`, which catches `InterruptedException` without ever
naming it.

## Check-then-act on a concurrent map

```java
if (!cache.containsKey(key)) {
    cache.put(key, expensive(key));      // two threads both see "absent"; expensive() runs twice
}
```

`ConcurrentHashMap` makes each call atomic, not the sequence. `computeIfAbsent(key, this::expensive)`
is the atomic version, and it is why the method exists.

## `volatile` on a counter

```java
private volatile int hits;
hits++;                                   // read, add, write — a race with a visibility guarantee
```

`volatile` makes the write visible; it does not make three operations one. Lost updates under
concurrency. Use `AtomicInteger`.

## Locking on a shared object

```java
synchronized (this)          { ... }      // any caller holding your instance can deadlock you
synchronized ("LOCK")        { ... }      // interned: a JVM-wide lock shared with unrelated code
synchronized (Boolean.TRUE)  { ... }      // same
```

Lock on a `private final Object lock = new Object();` that no one else can reach.

## `CompletableFuture` on the common pool

```java
CompletableFuture.supplyAsync(() -> httpClient.send(request));   // no executor
```

The no-arg overload runs on the common ForkJoinPool: sized for CPU work, shared with every parallel
stream in the JVM. One blocking HTTP call in there starves unrelated code. Pass an executor.

## A future with no timeout

```java
Order order = future.join();      // waits forever on a dependency having a bad day
```

`orTimeout(2, TimeUnit.SECONDS)` turns a hang into an error you can handle.

## `ThreadLocal` as a per-thread cache, under virtual threads

```java
private static final ThreadLocal<SimpleDateFormat> FORMAT =
        ThreadLocal.withInitial(() -> new SimpleDateFormat("yyyy-MM-dd"));
```

The reasoning was "one object per thread, and there are 200 threads". With one virtual thread per task
there are a million threads, and now a million `SimpleDateFormat`s. (This particular one should be a
`DateTimeFormatter`, which is immutable and thread-safe, and needs no cache at all.)

For ambient *context* rather than a cache, use a `ScopedValue` — final in Java 25.
