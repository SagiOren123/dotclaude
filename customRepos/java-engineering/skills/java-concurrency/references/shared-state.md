# Shared mutable state

Every concurrency bug that is not a deadlock is here: two threads, one piece of state, no agreement
about who may touch it.

## Name the guard

For every mutable field reachable from more than one thread, you must be able to say *which* of these
it is. "It's probably fine" is not on the list.

| Strategy | Use when |
|---|---|
| **Immutable** | Always the first choice. A `record` with `final` components is safe by construction; no guard needed. |
| **Confined** | The state never leaves one thread. Document it — confinement is invisible in the type system. |
| **Concurrent collection** | `ConcurrentHashMap`, `CopyOnWriteArrayList`. Safe *per operation*. |
| **Atomic** | A single variable updated as a unit: `AtomicLong`, `AtomicReference`. |
| **Lock** | A compound action spanning several fields: `synchronized`, or `ReentrantLock` when you need `tryLock`/timeout/fairness. |

## `volatile` publishes; it does not make things atomic

```java
private volatile int count;

count++;                     // still a race: read, add, write — three steps, not one
```

`volatile` guarantees that a write is *visible* to the next reader, which is exactly what you need for
a flag:

```java
private volatile boolean running = true;    // one thread sets false; the loop sees it
while (running) { ... }
```

Without `volatile`, the JVM may hoist the read out of the loop and the flag is never observed. But a
read-modify-write needs an atomic or a lock:

```java
private final AtomicLong count = new AtomicLong();
count.incrementAndGet();
```

## A concurrent collection is safe per call, not per sequence

```java
// Race: two threads can both see "absent" and both put.
if (!map.containsKey(key)) {
    map.put(key, expensive(key));
}

// Atomic, and expensive() runs at most once per key.
map.computeIfAbsent(key, this::expensive);
```

`ConcurrentHashMap` makes every *individual* operation atomic. A check-then-act built from two of them
is still a race. Use the compound methods — `computeIfAbsent`, `merge`, `putIfAbsent`, `compute` — which
exist precisely because the naive sequence is broken.

(Do not call back into the same map from inside `computeIfAbsent` — the mapping function runs while the
bin is locked, and re-entering can deadlock.)

## Interrupts are cancellation

`InterruptedException` is not an error; it is a message: *someone wants you to stop*. There are exactly
two correct responses.

**Propagate it** — the right default, because it lets the caller decide:

```java
void fetch() throws InterruptedException {
    queue.take();
}
```

**Restore the flag** — when you cannot change the signature (a `Runnable`, an override):

```java
@Override
public void run() {
    try {
        queue.take();
    } catch (InterruptedException e) {
        Thread.currentThread().interrupt();     // preserve the signal for the caller above
        return;                                  // and actually stop
    }
}
```

Catching it and carrying on discards the flag *and* keeps working. The symptom is a `shutdownNow()`
that appears to do nothing and a JVM that will not exit.

Note that `catch (Exception e)` catches `InterruptedException` too. That is one of the reasons the
blanket catch is ruled out in the package's `CLAUDE.md`, and it is covered in full by the
`java-errors-nullability` skill.

## Deadlock: order your locks

Two locks acquired in opposite orders by two threads is the classic deadlock, and it is easy to write
without noticing:

```java
void transfer(Account from, Account to, BigDecimal amount) {
    synchronized (from) {
        synchronized (to) { ... }      // transfer(a, b) and transfer(b, a) deadlock
    }
}
```

Impose a global order — any consistent one will do:

```java
void transfer(Account from, Account to, BigDecimal amount) {
    Account first  = from.id() < to.id() ? from : to;
    Account second = from.id() < to.id() ? to : from;
    synchronized (first) {
        synchronized (second) { ... }
    }
}
```

Better still, hold one lock, or none: a single lock over the whole operation, or an immutable
event-sourced update, cannot deadlock against itself.

## Never lock on something a stranger can lock on

```java
synchronized (this) { ... }              // any caller holding your object can now deadlock you
synchronized ("LOCK") { ... }            // string literals are interned — this is a JVM-global lock
synchronized (Boolean.TRUE) { ... }      // likewise, and shared with every other class that does it
```

Lock on a private field that nothing else can reach:

```java
private final Object lock = new Object();
synchronized (lock) { ... }
```
