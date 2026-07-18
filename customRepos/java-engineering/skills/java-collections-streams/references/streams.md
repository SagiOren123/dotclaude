# Streams

## What a stream is for

A stream expresses a **transformation**: this collection, through these steps, becomes that value. It
is not a more fashionable `for` loop.

```java
// A transformation. The stream says exactly what it computes.
Map<Status, List<OrderDto>> byStatus = orders.stream()
        .filter(Order::isActive)
        .map(OrderDto::from)
        .collect(groupingBy(OrderDto::status));

// A side effect. This is a loop that has been made worse.
orders.stream().forEach(order -> repository.save(order));
```

The second one cannot `break`, cannot `continue`, gives a worse stack trace, and does nothing a loop
does not:

```java
for (Order order : orders) {
    repository.save(order);
}
```

The test: **does the pipeline produce a value?** If the terminal operation is `forEach` and the lambda
is doing I/O, mutation, or logging, write the loop.

## The shape

```java
source.stream()          // collection, Stream.of, Files.lines, IntStream.range
      .filter(...)       // intermediate — lazy, returns a stream
      .map(...)
      .sorted(...)
      .collect(...);     // terminal — runs the whole thing exactly once
```

Nothing executes until the terminal operation. A stream is consumed once — reusing one throws
`IllegalStateException`.

## `toList()` over `collect(toList())`

```java
List<OrderDto> dtos = orders.stream().map(OrderDto::from).toList();          // Java 16+, unmodifiable
List<OrderDto> dtos = orders.stream().map(OrderDto::from).collect(toList()); // older; modifiable, maybe
```

`.toList()` is shorter and returns an **unmodifiable** list — which is what you want almost every time.
Reach for `collect(toCollection(ArrayList::new))` only when the caller genuinely needs to mutate the
result.

(`.toList()` permits `null` elements; `Collectors.toUnmodifiableList()` rejects them.)

## Collectors worth knowing

```java
// Group
Map<Status, List<Order>> byStatus = orders.stream()
        .collect(groupingBy(Order::status));

// Group and aggregate in one pass — this is what groupingBy's second argument is for
Map<Status, Long> countByStatus = orders.stream()
        .collect(groupingBy(Order::status, counting()));

Map<Long, BigDecimal> spendByCustomer = orders.stream()
        .collect(groupingBy(Order::customerId,
                 reducing(BigDecimal.ZERO, Order::total, BigDecimal::add)));

// Partition — groupingBy for a boolean; always has both keys
Map<Boolean, List<Order>> paid = orders.stream()
        .collect(partitioningBy(Order::isPaid));

// To a map — and mind the duplicate key
Map<Long, Order> byId = orders.stream()
        .collect(toMap(Order::id, identity()));                    // throws IllegalStateException on a dupe
Map<Long, Order> byId = orders.stream()
        .collect(toMap(Order::id, identity(), (a, b) -> b));       // last wins, deliberately

// Join
String skus = orders.stream().map(Order::sku).collect(joining(", ", "[", "]"));
```

`toMap` without a merge function throws on a duplicate key. That default is a *feature* — it catches
the assumption you did not know you were making — so add the merge function only when duplicates are
genuinely expected, and say which one wins.

Never sum money with `summingDouble`. `BigDecimal` sums with `reducing(BigDecimal.ZERO, ..., BigDecimal::add)`.

## Gatherers: custom intermediate operations (Java 24+, final)

Source: JEP 485 (Stream Gatherers, final in Java 24).

Before gatherers, a stream could only do the intermediate operations the JDK shipped. Anything else —
a sliding window, a running total, take-until — meant leaving the stream. `Stream.gather` closes that
gap:

```java
// Fixed-size batches, e.g. for a bulk insert
List<List<Order>> batches = orders.stream()
        .gather(Gatherers.windowFixed(100))
        .toList();

// Sliding pairs, e.g. to diff consecutive readings
List<List<Reading>> pairs = readings.stream()
        .gather(Gatherers.windowSliding(2))
        .toList();

// A running total (stateful, ordered)
List<BigDecimal> running = amounts.stream()
        .gather(Gatherers.scan(() -> BigDecimal.ZERO, BigDecimal::add))
        .toList();
```

`windowFixed` is the one that earns its keep immediately: batching a stream for a bulk operation used
to require a manual loop and an index.

## Primitive streams

```java
int total = orders.stream().mapToInt(Order::quantity).sum();          // no boxing
IntStream.range(0, n).forEach(...);
OptionalDouble avg = orders.stream().mapToInt(Order::quantity).average();
```

`mapToInt`/`mapToLong`/`mapToDouble` avoid boxing every element, and they are where `sum()`,
`average()`, and `summaryStatistics()` live — `Stream<Integer>` has none of them.

## Parallel streams: measure, or do not

```java
orders.parallelStream().map(this::enrich).toList();
```

Three things are true at once, and all three surprise people:

1. **It runs on the common ForkJoinPool** — JVM-wide, shared with every other parallel stream and every
   `CompletableFuture.supplyAsync` without an executor. One blocking call inside it starves everything
   else in the process.
2. **The break-even is high.** Splitting, scheduling, and merging cost real time. Under roughly 10,000
   elements of cheap work, the sequential stream usually wins.
3. **It needs a splittable source and a stateless lambda.** `ArrayList` and arrays split well;
   `LinkedList` and `Stream.iterate` do not. A lambda that touches shared mutable state is a race.

Blocking I/O in a parallel stream is the worst case: it holds a common-pool thread while doing nothing.
That work belongs on a virtual thread — see `../~/gitClones/dotclaude/customRepos/java-engineering/skills/java-concurrency/`.

## Do not mutate from inside a pipeline

```java
List<OrderDto> results = new ArrayList<>();
orders.stream().forEach(o -> results.add(OrderDto.from(o)));    // works sequentially, races in parallel
```

`.map(OrderDto::from).toList()` says it in one line, is safe under parallelism, and does not need the
accumulator to exist.
