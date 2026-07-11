# Java — deep dive

Baseline: Java 25 LTS. Assume records, sealed types, pattern-matching `switch`, text blocks, virtual threads, stream gatherers, scoped values, and flexible constructor bodies are all **final** and safe to ship. `StructuredTaskScope` (structured concurrency) and stable values are still **preview** on 25 — do not ship code that depends on them; use an `ExecutorService` for fan-out instead.

## 1. API design

The core discipline: **every `public` member is a promise you can't take back.** Start `private`/package-private, widen only on evidence. A field is never `public`.

- **Immutable by default.** `final` class, `final` fields, no setters, state supplied at construction, defensive copies of mutable components in and out. An immutable object is thread-safe for free, cacheable, and safe as a map key. Prefer a `record` — write a hand-rolled immutable class only when you need hidden state, lazy computation, or an identity-based `equals`.
- **Static factories over constructors.** A factory has a name (`Range.atLeast(3)`), can cache/return a subtype, can fail with `Optional.empty()` instead of throwing, and can coexist with a same-shaped sibling constructor. Reach for a **builder** only past ~4 optional parameters; validate in `build()`, not each setter.
- **`equals`/`hashCode` are one contract, not two.** Override together, over the same *immutable* fields — hashing a mutable field files the object under a hash that later goes stale, and it becomes unreachable in its own map/set (nothing throws). `compareTo` must agree with `equals` or `TreeSet`/`HashSet` disagree about what a duplicate is (`BigDecimal("1.0")` vs `"1.00"` is the textbook case). Subclassing an `equals` that uses `instanceof` breaks symmetry — make value classes `final`, prefer composition. Records get all three generated, consistently, for free — that's why "most classes needing these contracts should be records."
- **Never publish a live handle.** A public field, a getter returning the internal list, or a constructor stashing the caller's mutable argument all hand out mutable internal state. Copy at the boundary (`List.copyOf` in, an unmodifiable view or copy out).
- **Small interfaces, composition over inheritance.** Split interfaces by client. Extending a concrete class (e.g. `ArrayList`) couples you to its undocumented internals (`addAll` calling `add()` internally is a classic double-count bug); `default` methods let you *evolve* an interface without breaking implementers.
- **Evolution:** source-compatible ≠ binary-compatible. Safe: add a method, add a `default` method, add a private field, add an enum constant (unless an exhaustive `switch` with no `default` — then it's a deliberate compile error at every site). Breaking: add an abstract interface method, remove/rename anything public, change a parameter or return type (even widening `List`→`Collection` breaks the descriptor), add a parameter (add an overload instead), add a record component (changes the canonical constructor). Deprecate with `@Deprecated(since=, forRemoval=true)` and name the replacement before removing.

## 2. Collections and streams

**Interface in the signature, implementation in the constructor.** `List<Order> findAll()`, never `ArrayList<Order>` — the signature should promise the least it can.

- **Immutable constants use factories.** `List.of(...)`/`Map.of(...)`/`Set.of(...)` are genuinely immutable and reject `null` at construction. `static final List<X> = new ArrayList<>(...)` is a trap: `final` protects the reference, not the contents.
- **Copy at the boundary**, both directions: `List.copyOf(items)` on the way in (free if already immutable), `Collections.unmodifiableList` (a *view*, reflects later mutation) or a copy (a *snapshot*) on the way out — choose deliberately.
- **A stream computes a value; a loop causes an effect.** `orders.stream().forEach(o -> repository.save(o))` is a loop made harder to debug and impossible to `break` out of — write the loop. Test: does the terminal operation produce something?
- **`.toList()` over `collect(toList())`** — shorter, unmodifiable (permits `null`; `toUnmodifiableList()` doesn't). Use `collect(toCollection(ArrayList::new))` only when the caller must mutate the result.
- **Collectors:** `groupingBy(f, counting())` / `groupingBy(f, reducing(...))` aggregate in one pass; `partitioningBy` for booleans (always has both keys); `toMap` throws on a duplicate key by default — that's a feature, add a merge function only when duplicates are expected. Never sum money with `summingDouble` — use `reducing(BigDecimal.ZERO, f, BigDecimal::add)`.
- **Stream gatherers (JEP 485, final Java 24)** fill the gap the JDK's fixed intermediate ops left: `Gatherers.windowFixed(100)` for batching, `windowSliding(2)` for pairs, `scan(...)` for a running total.
- **Parallel streams:** run on the JVM-wide common `ForkJoinPool` shared with every other parallel stream and unexecutored `CompletableFuture`; break-even is roughly 10,000 elements of cheap, stateless, splittable work. Blocking I/O inside one is the worst case — that belongs on a virtual thread.
- Iterate-and-remove: `orders.removeIf(Order::isCancelled)`, never `remove()` mid for-each (`ConcurrentModificationException`, despite the name). Sequenced collections (`getFirst/getLast/reversed()`, Java 21+) replace `LinkedList`-only idioms uniformly across `List`/`LinkedHashMap`/`LinkedHashSet`/`TreeSet`.

## 3. Concurrency, incl. virtual threads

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

## 4. Errors and nullability

- **Design the exception type, not just the message.** The type is the caller's routing decision (`catch`); fields are the debugger's evidence. `OrderNotFoundException(id)` with an `orderId()` accessor, not `RuntimeException("error")`.
- **Unchecked by default.** Checked only when the immediate caller will write a meaningful, different `catch` — otherwise it's ceremony that produces `catch (Exception e) { throw new RuntimeException(e); }` everywhere.
- **Never `catch (Exception e)` or `catch (Throwable t)`.** It also swallows `InterruptedException` (hangs shutdown) and your own bugs (`NullPointerException`, `ClassCastException`) as a logged fallback. The one legitimate exception is a top-level dispatch loop that must keep running — and even there, re-interrupt on `InterruptedException`.
- **A `catch` that does nothing the caller couldn't do better should not exist** — let it propagate. Wrap only to change abstraction level, and always keep the cause (`new InvalidOrderException(msg, e)`) or the stack trace dead-ends in the log.
- **try-with-resources**, always — a hand-written `finally { close(); }` lets a throwing `close()` silently replace the real exception; try-with-resources attaches it as *suppressed* instead. `finally` must never `return`/`throw` — it discards whatever the `try` produced or threw.
- **`Optional` is a return type, full stop** — never a field (three states: null/empty/present), never a parameter (overload instead), never a collection element (`List.of()` already represents empty). `optional.get()` is `NoSuchElementException` with extra steps — use `orElseThrow(() -> new X(id))`, `map`, `ifPresentOrElse`.
- **Never return `null` from a collection-returning method** — `List.of()`, always. `Objects.requireNonNull(x, "name")` at the constructor boundary fails at the violation, not three frames later on a field access. JSpecify's `@NullMarked`/`@Nullable` gives static tools (NullAway, IntelliJ) the non-null-by-default contract that `Optional` doesn't reach (fields, parameters) — pick one convention per codebase and stay consistent.

## 5. Modern idioms: records, sealed types, pattern matching

- **Data is a `record`.** Canonical constructor, accessors, `equals`/`hashCode`/`toString` generated from the components — none of them can drift independently. **Validate and normalize in the compact constructor** (no parameter list, runs before fields are set): `Objects.requireNonNull(...)`, or reassign a parameter to store a normalized value. **Copy mutable components in and out** (`items = List.copyOf(items)`) — a record is only shallowly immutable, and a mutable component both leaks and changes the record's `hashCode` while it sits in a `HashMap`. A record with an array component gets reference-equality `equals` — use `List<T>` instead. Records are the wrong tool for mutable-state entities, hidden state, or single-field identity (JPA entities, not records).
- **A closed set of alternatives is a `sealed interface permits ...`**, its implementers records. **Switch over it exhaustively, no `default`** — that's the entire value proposition: adding a variant to `permits` breaks the build at every unhandled `switch`, instead of silently falling into a `default` arm. If a real catch-all is wanted, match the base type explicitly so intent is visible.
- **Record patterns deconstruct**, nesting is where they pay off: `case Card(Issuer(String name, String country), String last4) -> ...` skips every accessor call. `when` guards refine a case but never count toward exhaustiveness — pair every guarded case with an unguarded one. A pattern `switch` throws NPE on `null` unless you add `case null ->` explicitly.
- **`instanceof` with binding** (`obj instanceof Order order`) removes the cast; the binding's scope follows control flow, which makes early-return guards read cleanly.
- **`var`** only where the right-hand side already names the type (`var orders = new ArrayList<Order>()`) — not when the type *is* the information the reader needs.
- **Flexible constructor bodies (JEP 513, final in 25)** allow statements — including validation — before `super(...)`/`this(...)`, as long as they don't read the instance under construction.
- **What's still preview on 25 and must not ship:** `StructuredTaskScope` (structured concurrency), stable values (JEP 502), primitive types in patterns (JEP 507). `--enable-preview` stamps the class file with the exact JDK that produced it; no other JDK — not even the next patch — will load it.
