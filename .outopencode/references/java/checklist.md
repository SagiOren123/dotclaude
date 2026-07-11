# Checklist: java

Part of the Java deep dive. Run before calling the code done. Siblings: `api-design.md`,
`collections-streams.md`, `concurrency.md`, `errors-nullability.md`, `modern-idioms.md`.

## API design

### Surface

- [ ] Nothing is `public` that a caller outside the package does not need
- [ ] Every field is `private`
- [ ] Every class is `final`, or is deliberately designed for inheritance and documents what calls what
- [ ] No `protected` member exists without a considered subclassing contract
- [ ] No unused public method exists "just in case"
- [ ] Interfaces are small enough that an implementer is not burdened by methods their clients never call

### Values

- [ ] Every value type is immutable: `final` class, `final` fields, no setters, state at construction
- [ ] Every mutating operation returns a new instance rather than changing this one
- [ ] Anything with more than ~4 optional parameters has a builder that validates in `build()`
- [ ] Static factories are used where a name, a cached instance, or a subtype return would help
- [ ] Anything that could be a `record` is one

### Contracts

- [ ] `equals` and `hashCode` are overridden together, over exactly the same fields
- [ ] Every field in `hashCode` is immutable
- [ ] `equals` is symmetric — the class is `final`, or `equals` uses `getClass()` deliberately
- [ ] `compareTo` (if present) agrees with `equals`, and is built from `Comparator.comparing`, never subtraction
- [ ] `toString` is overridden, and prints no secret (including on records, whose generated one prints everything)
- [ ] Money is compared with `compareTo`, never `equals`

### Boundaries

- [ ] Every collection accepted at a public boundary is copied
- [ ] Every collection returned is unmodifiable (a view or a snapshot — chosen deliberately)
- [ ] No method returns a reference to internal mutable state

### Evolution

- [ ] No public method's parameter or return type changed (binary-incompatible, even when it widens)
- [ ] New interface methods are `default`, not abstract
- [ ] Removals are `@Deprecated(forRemoval = true)` first, with the replacement named in the Javadoc
- [ ] No overload pair differs only by types a caller could confuse (`int`/`Integer`)

## Collections & streams

### Collections

- [ ] Every signature declares an interface (`List`, `Map`, `Set`), not an implementation
- [ ] Every constant collection is `List.of` / `Map.of` / `Set.of`, not a `final` mutable one
- [ ] Every collection accepted at a public boundary is copied (`List.copyOf`)
- [ ] Every collection returned from a public boundary is unmodifiable (a view or a snapshot — chosen deliberately)
- [ ] No collection-returning method returns `null`
- [ ] Every map key is immutable (a record, a `String`, an enum) — nothing whose `hashCode` can change
- [ ] `EnumMap` / `EnumSet` wherever the keys are an enum
- [ ] No `LinkedList` (use `ArrayList`, or `ArrayDeque` for a queue)
- [ ] Removal during iteration uses `removeIf` or an explicit `Iterator`

### Streams

- [ ] Every stream produces a value; no `forEach` performs I/O, mutation, or logging
- [ ] No pipeline mutates a collection declared outside it
- [ ] `.toList()` rather than `collect(toList())`, unless the caller needs a mutable result
- [ ] Every `toMap` either cannot have duplicate keys, or passes a merge function on purpose
- [ ] Numeric aggregation uses `mapToInt`/`mapToLong` (no boxing), and money uses `BigDecimal::add`
- [ ] Every `parallelStream()` / `.parallel()` was measured, is non-blocking, and has a splittable source
- [ ] Batching uses `Gatherers.windowFixed` rather than a hand-rolled index loop
- [ ] No stream is consumed twice

## Concurrency

### Threads

- [ ] Every blocking (I/O-bound) task runs on a virtual thread, one per task
- [ ] Every CPU-bound task runs on a platform pool sized to `availableProcessors()`
- [ ] No virtual threads are pooled (`newFixedThreadPool` with a virtual factory)
- [ ] Every `ExecutorService` is closed — try-with-resources, or an explicit `shutdown()` in a `finally`
- [ ] Concurrency is bounded at the scarce resource (a `Semaphore`, the connection pool), not at the thread count
- [ ] `-Djdk.tracePinnedThreads=full` shows no pinning under load (native frames, class initializers)

### Shared state

- [ ] Every mutable field reachable from two threads names its guard: immutable, confined, concurrent collection, atomic, or lock
- [ ] No `volatile` on anything updated with `++`, `+=`, or a read-modify-write
- [ ] No check-then-act (`containsKey` then `put`) on a concurrent collection — compound methods instead
- [ ] Locks are private objects, never `this`, a string literal, or a boxed constant
- [ ] Multiple locks are acquired in a globally consistent order

### Cancellation

- [ ] Every `InterruptedException` either propagates or calls `Thread.currentThread().interrupt()`
- [ ] No `catch (Exception e)` sits where an `InterruptedException` can reach it
- [ ] Every blocking wait has a timeout

### Context and futures

- [ ] Ambient context uses a `ScopedValue` (final in 25), not a `ThreadLocal`
- [ ] No `ThreadLocal` is used as a per-thread cache of an expensive object
- [ ] Every `CompletableFuture.*Async` passes an explicit executor (never the common ForkJoinPool)
- [ ] Every future has an `orTimeout` or `completeOnTimeout`
- [ ] Nothing relies on `CompletableFuture.cancel(true)` interrupting the running task — it does not

### Shipping

- [ ] No `StructuredTaskScope` on the compile path — it is preview on 25 and cannot be shipped

## Errors & nullability

### Exceptions

- [ ] No `catch (Exception e)` or `catch (Throwable t)` outside a deliberate top-level keep-running loop
- [ ] Every `catch` block does something the caller could not: fall back, retry, add context, decide
- [ ] No empty `catch` block, and no `printStackTrace()`
- [ ] Every wrapped exception passes the cause (`new XException(msg, e)`)
- [ ] Every custom exception carries the identifier needed to investigate it, with an accessor
- [ ] Unchecked by default; a checked exception exists only where a caller will really write a `catch`
- [ ] No exception used for an expected outcome (parsing user input, a missing key)
- [ ] No `return` or `throw` inside a `finally`

### Resources

- [ ] Every `AutoCloseable` is opened in a try-with-resources, not closed in a `finally`
- [ ] Every `ExecutorService` is closed (its `close()` awaits termination)

### Absence

- [ ] `Optional` appears only as a return type — never a field, parameter, or collection element
- [ ] No `Optional.get()`; every unwrap is `orElseThrow`, `orElse`, `orElseGet`, `map`, or `ifPresent`
- [ ] No `isPresent()` / `get()` pair where a `map` or `ifPresent` says it directly
- [ ] `orElseGet` (not `orElse`) wherever the default is expensive to construct
- [ ] Every collection-returning method returns `List.of()` rather than `null`
- [ ] Public constructors and entry points `requireNonNull` their arguments
- [ ] If the codebase uses JSpecify: the package is `@NullMarked` and every nullable type says `@Nullable`

## Modern idioms

### Types

- [ ] Every data carrier is a `record`, not a class with hand-written `equals`/`hashCode`
- [ ] No record component is a caller-supplied mutable collection or array without a copy in the compact constructor
- [ ] Every record with an array component overrides `equals`/`hashCode` (the generated ones compare references) — or uses a `List` instead
- [ ] Nothing that needs a lifecycle, a proxy, or ID-based identity is a record (entities are classes)
- [ ] Every closed set of alternatives is a `sealed interface`, and its permitted types are records

### Pattern matching

- [ ] No `switch` over a sealed type or an enum has a `default` arm
- [ ] Every guarded (`when`) case has an unguarded partner for the same type
- [ ] Guarded cases appear before the unguarded case they refine
- [ ] `null` is handled with `case null` or deliberately left to throw
- [ ] `instanceof` with a cast on the next line has been replaced by an `instanceof` pattern
- [ ] Where every switch arm just delegates to the variant, the operation has been moved onto the interface instead

### Syntax

- [ ] Every `var` sits beside a right-hand side that names the type
- [ ] No `var x = new ArrayList<>()` (infers `ArrayList<Object>`)
- [ ] Multi-line strings are text blocks; none of them interpolates user input into SQL
- [ ] Constructor validation runs before `super(...)` where that reads better (Java 25)

### Shipping

- [ ] `--enable-preview` appears nowhere in the build
- [ ] No structured concurrency, stable values, or primitive-type patterns on the compile path (all preview on 25)
- [ ] The release target is 25, and the class files load on a stock JDK 25
