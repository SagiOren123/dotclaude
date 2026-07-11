# Collections and streams

Part of the Java deep dive. Siblings: `api-design.md`, `concurrency.md`, `errors-nullability.md`, `modern-idioms.md`.

**Interface in the signature, implementation in the constructor.** `List<Order> findAll()`, never `ArrayList<Order>` — the signature should promise the least it can.

- **Immutable constants use factories.** `List.of(...)`/`Map.of(...)`/`Set.of(...)` are genuinely immutable and reject `null` at construction. `static final List<X> = new ArrayList<>(...)` is a trap: `final` protects the reference, not the contents.
- **Copy at the boundary**, both directions: `List.copyOf(items)` on the way in (free if already immutable), `Collections.unmodifiableList` (a *view*, reflects later mutation) or a copy (a *snapshot*) on the way out — choose deliberately.
- **A stream computes a value; a loop causes an effect.** `orders.stream().forEach(o -> repository.save(o))` is a loop made harder to debug and impossible to `break` out of — write the loop. Test: does the terminal operation produce something?
- **`.toList()` over `collect(toList())`** — shorter, unmodifiable (permits `null`; `toUnmodifiableList()` doesn't). Use `collect(toCollection(ArrayList::new))` only when the caller must mutate the result.
- **Collectors:** `groupingBy(f, counting())` / `groupingBy(f, reducing(...))` aggregate in one pass; `partitioningBy` for booleans (always has both keys); `toMap` throws on a duplicate key by default — that's a feature, add a merge function only when duplicates are expected. Never sum money with `summingDouble` — use `reducing(BigDecimal.ZERO, f, BigDecimal::add)`.
- **Stream gatherers (JEP 485, final Java 24)** fill the gap the JDK's fixed intermediate ops left: `Gatherers.windowFixed(100)` for batching, `windowSliding(2)` for pairs, `scan(...)` for a running total.
- **Parallel streams:** run on the JVM-wide common `ForkJoinPool` shared with every other parallel stream and unexecutored `CompletableFuture`; break-even is roughly 10,000 elements of cheap, stateless, splittable work. Blocking I/O inside one is the worst case — that belongs on a virtual thread.
- Iterate-and-remove: `orders.removeIf(Order::isCancelled)`, never `remove()` mid for-each (`ConcurrentModificationException`, despite the name). Sequenced collections (`getFirst/getLast/reversed()`, Java 21+) replace `LinkedList`-only idioms uniformly across `List`/`LinkedHashMap`/`LinkedHashSet`/`TreeSet`.
