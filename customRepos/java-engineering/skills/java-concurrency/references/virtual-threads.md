# Virtual threads

Source: JEP 444 (Virtual Threads, final in Java 21); JEP 491 (Synchronize Virtual Threads without
Pinning, Java 24).

A virtual thread is a `Thread` that the JVM, not the OS, schedules. It costs roughly a kilobyte
instead of a megabyte, starts in microseconds, and — the entire point — **can be blocked for free**.

## The one decision that matters

| The work | The thread | Why |
|---|---|---|
| Blocking I/O: a database call, an HTTP request, reading a file, waiting on a queue | **Virtual**, one per task | The thread spends its life parked. Parking a virtual thread returns the carrier to the pool; parking a platform thread wastes an OS thread. |
| CPU-bound: parsing, hashing, image work, a tight numeric loop | **Platform**, bounded pool | The work never parks. A virtual thread here holds its carrier for the whole computation and adds scheduling overhead for nothing. |

The throughput win is entirely about *blocked* time. A service that spends 95% of a request waiting on
a database goes from "a few hundred concurrent requests, bounded by the thread pool" to "as many as
the database will take" — and that last clause is where the bound moves to, which is why the
`Semaphore` below matters.

## One thread per task

```java
try (var executor = Executors.newVirtualThreadPerTaskExecutor()) {
    for (Order order : orders) {
        executor.submit(() -> notify(order));      // a new virtual thread each, and that is correct
    }
}   // close() waits for every task to finish
```

`ExecutorService` is `AutoCloseable`, so try-with-resources both awaits completion and shuts down.

Never pool them:

```java
// Wrong: rations a resource that is not scarce, and caps you at 200 concurrent tasks for no reason.
Executors.newFixedThreadPool(200, Thread.ofVirtual().factory());
```

## Bound the resource that is actually scarce

Unlimited virtual threads means unlimited *concurrent load on whatever they call*. The limit belongs
at that resource, not on the threads:

```java
private final Semaphore dbPermits = new Semaphore(20);   // the connection pool has 20 connections

void handle(Order order) throws InterruptedException {
    dbPermits.acquire();
    try {
        repository.save(order);
    } finally {
        dbPermits.release();
    }
}
```

This is the mental shift virtual threads demand: you stop sizing threads and start naming the real
bottleneck.

## Sizing a platform pool for CPU work

```java
int cores = Runtime.getRuntime().availableProcessors();
ExecutorService cpu = Executors.newFixedThreadPool(cores);
```

More threads than cores does not create more CPU. `availableProcessors()` respects container CPU
limits on a modern JDK, so this is also the right number inside Kubernetes.

## What still pins a carrier

Pinning means a virtual thread holds its carrier platform thread while blocked, so the carrier cannot
run anything else. Enough pinned carriers and the scheduler starves.

**`synchronized` no longer pins.** JEP 491 (Java 24) made the JVM's monitors virtual-thread-aware: a
virtual thread can acquire, hold, and release a monitor independently of its carrier. The widely
repeated advice to rewrite every `synchronized` block as a `ReentrantLock` for virtual-thread
friendliness is obsolete on this baseline. (`ReentrantLock` remains the right tool when you want
`tryLock`, fairness, or a timeout — just not as a pinning workaround.)

Still pins:

- A **native frame** — a call into JNI, and some third-party native libraries.
- A **class initializer** (`<clinit>`) that blocks while another thread waits on the same class.

Find them under real load:

```bash
java -Djdk.tracePinnedThreads=full -jar target/app.jar
```

## Do not cache anything per thread

The old `ThreadLocal` cache — "one expensive object per thread, there are only 200 threads" — becomes
one expensive object per *task* when there are a million of them. See `context-and-futures.md` for
scoped values, which is what `ThreadLocal` was being used for in the first place.

## Turning them on in a framework

You rarely construct these yourself in a web application. Spring Boot exposes one property:

```yaml
spring:
  threads:
    virtual:
      enabled: true
```

which puts request handling on virtual threads. The Semaphore-at-the-bottleneck point above applies
immediately, because your database pool did not get any bigger.
