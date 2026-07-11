# Anti-patterns: java

Part of the Java deep dive. Worked wrong-code → why it breaks → right-code examples. Siblings:
`api-design.md`, `collections-streams.md`, `concurrency.md`, `errors-nullability.md`, `modern-idioms.md`.

## API design

### `equals` without `hashCode`

```java
public class Point {
    private final int x, y;

    @Override
    public boolean equals(Object o) {
        return o instanceof Point p && x == p.x && y == p.y;
    }
    // no hashCode
}
```

Two equal points get `Object`'s identity hash, land in different buckets, and:

```java
set.add(new Point(1, 2));
set.contains(new Point(1, 2));      // false
```

Nothing throws. The `HashSet` now holds two elements it will tell you are equal. Override both, over
the same fields, or make it a record.

### `hashCode` over mutable state

```java
public class Tag {
    private String name;                                  // not final
    public void setName(String name) { this.name = name; }

    @Override public int hashCode() { return Objects.hash(name); }
}

map.put(tag, value);
tag.setName("other");
map.remove(tag);        // fails — the entry is filed under the old hash and is now unreachable
```

The entry is in the map for the life of the map, and nothing can find it. Hash immutable fields only.

### An `equals` that a subclass makes asymmetric

```java
class Point           { public boolean equals(Object o) { return o instanceof Point p && ...; } }
class ColorPoint extends Point { /* adds color to equals */ }

point.equals(colorPoint);   // true
colorPoint.equals(point);   // false
```

`List.contains` now depends on comparison order. There is no fix that keeps both symmetry and a value
component added by a subclass — which is why value types are `final` (and records are final for you).

### `compareTo` inconsistent with `equals`

```java
Set<BigDecimal> hash = new HashSet<>(List.of(new BigDecimal("1.0"), new BigDecimal("1.00")));  // size 2
Set<BigDecimal> tree = new TreeSet<>(List.of(new BigDecimal("1.0"), new BigDecimal("1.00")));  // size 1
```

Same input, two collections, two different answers about what a duplicate is. When you write a
`compareTo`, make it agree with `equals` — and when you *use* `BigDecimal`, remember that the JDK's own
does not, which is why money is compared with `compareTo`.

### `compareTo` by subtraction

```java
public int compareTo(Order other) {
    return (int) (this.total - other.total);       // overflows; truncates; silently reverses the sort
}
```

`Integer.compare(a, b)`, or a `Comparator.comparing(...)` chain.

### Public fields

```java
public class Config {
    public int timeout;         // cannot validate, cannot log, cannot make lazy, cannot ever remove
}
```

Private field, and expose only what a caller genuinely needs.

### Leaking internal mutable state

```java
public List<Item> getItems() {
    return items;               // the caller can clear() your order's contents
}

public Order(List<Item> items) {
    this.items = items;         // the caller kept their reference and can mutate it later
}
```

Copy on the way in (`List.copyOf`), and return an unmodifiable view or a snapshot on the way out.

### Extending a class to reuse its code

```java
public class CountingList<E> extends ArrayList<E> {
    @Override public boolean add(E e)                        { count++; return super.add(e); }
    @Override public boolean addAll(Collection<? extends E> c) { count += c.size(); return super.addAll(c); }
}
```

`ArrayList.addAll` calls `add` internally, so every element is counted twice — and nothing in this file
reveals it. You are coupled to a superclass's undocumented implementation choices, which it may change
in any release. Compose: hold a `List`, delegate to it, count once.

### The telescoping constructor

```java
new Order(1, "SKU", 3, null, null, true, null);
```

Nobody can read that call site, and the compiler cannot tell you when two arguments of the same type are
swapped. A builder or named static factories.

### A `toString` that prints a secret

```java
public record Credentials(String user, String password) {}

log.info("authenticating {}", credentials);      // password is now in the log, forever
```

A record's generated `toString` includes every component. Override it on anything that holds a secret.

### A "just in case" public method

```java
public void reset() { ... }        // nothing calls it
```

Unused public API still has to be maintained, tested, and kept working — and once it ships, somebody
depends on it. Delete it; add it back when a caller exists.

## Collections & streams

### `stream().forEach()` as a loop

```java
orders.stream().forEach(order -> repository.save(order));
```

No transformation, no result — just iteration, wrapped in machinery that removes `break`, removes
`continue`, and lengthens the stack trace. If anyone later adds `.parallel()`, the saves also become
unordered and concurrent.

```java
for (Order order : orders) {
    repository.save(order);
}
```

### Mutating an external list from a pipeline

```java
List<OrderDto> results = new ArrayList<>();
orders.stream()
      .filter(Order::isActive)
      .forEach(o -> results.add(OrderDto.from(o)));
```

Correct sequentially, a data race the moment it is parallel, and three lines where one will do:

```java
List<OrderDto> results = orders.stream()
        .filter(Order::isActive)
        .map(OrderDto::from)
        .toList();
```

### The mutable "constant"

```java
public static final List<String> ROLES = new ArrayList<>(List.of("USER", "ADMIN"));
```

`final` freezes the reference, not the contents. Any code anywhere can `ROLES.add("ROOT")`, and every
subsequent reader sees it. `public static final List<String> ROLES = List.of("USER", "ADMIN");`

### Leaking the internal collection

```java
public class Order {
    private final List<Item> items = new ArrayList<>();

    public List<Item> getItems() {
        return items;              // the caller can now clear() your order
    }
}
```

Return `Collections.unmodifiableList(items)` (a live view) or `List.copyOf(items)` (a snapshot).

The mirror image, on the way in:

```java
    public Order(List<Item> items) {
        this.items = items;        // the caller kept their reference and can mutate it later
    }
```

### Removing while iterating

```java
for (Order order : orders) {
    if (order.isCancelled()) {
        orders.remove(order);      // ConcurrentModificationException, on a single thread
    }
}
```

`orders.removeIf(Order::isCancelled);`

### `toMap` on data with duplicate keys

```java
Map<String, Order> bySku = orders.stream()
        .collect(toMap(Order::sku, identity()));       // IllegalStateException on the second dupe
```

The throw is the right default — it caught an assumption you did not know you were making. Decide what
duplicates mean, then say so: `toMap(Order::sku, identity(), (a, b) -> b)` for last-wins, or group
instead: `groupingBy(Order::sku)`.

### `parallelStream()` because it sounds faster

```java
orders.parallelStream().map(this::callPricingService).toList();
```

Two bugs. The common ForkJoinPool is JVM-wide, so a blocking HTTP call in there starves every other
parallel stream in the process. And parallelism has a break-even — under ~10k elements of cheap work,
the splitting and merging cost more than they save.

Blocking I/O over a collection is a virtual-thread job (see the concurrency section), not a parallel
stream.

### `Collectors.summingDouble` on money

```java
double total = orders.stream().collect(summingDouble(o -> o.total().doubleValue()));
```

`double` cannot represent `0.1`. Sum `BigDecimal` with `BigDecimal::add`:

```java
BigDecimal total = orders.stream()
        .map(Order::total)
        .reduce(BigDecimal.ZERO, BigDecimal::add);
```

### A mutable object as a map key

```java
var key = new MutableKey("a");
map.put(key, value);
key.setName("b");
map.get(key);        // null: the entry is filed under the old hash
```

The entry is still in the map, in the bucket for the old hash, unreachable. Keys are immutable —
use a record.

### Boxing a whole stream to sum it

```java
int total = orders.stream().map(Order::quantity).reduce(0, Integer::sum);   // boxes every element
int total = orders.stream().mapToInt(Order::quantity).sum();                // does not
```

### `LinkedList`

```java
List<Order> queue = new LinkedList<>();
```

It loses to `ArrayList` on iteration and indexing (pointer chasing, no cache locality) and to
`ArrayDeque` on queue operations. There is essentially no workload where it is the right choice.

## Concurrency

Bugs that pass code review, pass their tests, and fail under load.

### A pool of virtual threads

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

### Virtual threads for CPU-bound work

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

### Rewriting `synchronized` as `ReentrantLock` "for virtual threads"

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

### The swallowed interrupt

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

### Check-then-act on a concurrent map

```java
if (!cache.containsKey(key)) {
    cache.put(key, expensive(key));      // two threads both see "absent"; expensive() runs twice
}
```

`ConcurrentHashMap` makes each call atomic, not the sequence. `computeIfAbsent(key, this::expensive)`
is the atomic version, and it is why the method exists.

### `volatile` on a counter

```java
private volatile int hits;
hits++;                                   // read, add, write — a race with a visibility guarantee
```

`volatile` makes the write visible; it does not make three operations one. Lost updates under
concurrency. Use `AtomicInteger`.

### Locking on a shared object

```java
synchronized (this)          { ... }      // any caller holding your instance can deadlock you
synchronized ("LOCK")        { ... }      // interned: a JVM-wide lock shared with unrelated code
synchronized (Boolean.TRUE)  { ... }      // same
```

Lock on a `private final Object lock = new Object();` that no one else can reach.

### `CompletableFuture` on the common pool

```java
CompletableFuture.supplyAsync(() -> httpClient.send(request));   // no executor
```

The no-arg overload runs on the common ForkJoinPool: sized for CPU work, shared with every parallel
stream in the JVM. One blocking HTTP call in there starves unrelated code. Pass an executor.

### A future with no timeout

```java
Order order = future.join();      // waits forever on a dependency having a bad day
```

`orTimeout(2, TimeUnit.SECONDS)` turns a hang into an error you can handle.

### `ThreadLocal` as a per-thread cache, under virtual threads

```java
private static final ThreadLocal<SimpleDateFormat> FORMAT =
        ThreadLocal.withInitial(() -> new SimpleDateFormat("yyyy-MM-dd"));
```

The reasoning was "one object per thread, and there are 200 threads". With one virtual thread per task
there are a million threads, and now a million `SimpleDateFormat`s. (This particular one should be a
`DateTimeFormatter`, which is immutable and thread-safe, and needs no cache at all.)

For ambient *context* rather than a cache, use a `ScopedValue` — final in Java 25.

## Errors & nullability

### `catch (Exception e)`

```java
try {
    return client.fetch(id);
} catch (Exception e) {
    log.warn("fetch failed", e);
    return Order.EMPTY;
}
```

You were thinking of a network timeout. You also just caught:

- the `InterruptedException` that was cancelling this task — now discarded, so shutdown hangs;
- the `NullPointerException` that is a bug in `client.fetch` — now a warning and a fallback, shipped;
- the `IllegalStateException` from a misconfiguration that should have failed at startup.

Every one of them becomes `Order.EMPTY` and a log line nobody reads. Catch `IOException`, or whatever
you can genuinely act on.

### The swallowed exception

```java
try {
    Files.delete(temp);
} catch (IOException e) {
    // whatever
}

} catch (IOException e) {
    e.printStackTrace();          // the same bug, with a receipt printed to stdout
}
```

`printStackTrace` writes to `System.err`, bypasses your logging configuration, carries no correlation
id, and appears in no aggregator. The method returns normally and the caller proceeds as if the work
was done.

If a failure really is ignorable, prove that you thought about it:

```java
} catch (IOException e) {
    // Best-effort cleanup; the OS reaps the temp dir on reboot regardless.
    log.debug("could not delete {}", temp, e);
}
```

### Wrapping without the cause

```java
} catch (SQLException e) {
    throw new RepositoryException("query failed");     // where did e go?
}
```

The stack trace that names the constraint, the column, and the line is gone. Pass the cause:
`new RepositoryException("query failed", e)`.

### `finally` that closes

```java
Connection connection = dataSource.getConnection();
try {
    return execute(connection);
} finally {
    connection.close();
}
```

If `execute` throws *and* `close` throws, `close`'s exception propagates and the real one is lost —
you get "socket already closed" instead of the constraint violation that caused it. try-with-resources
suppresses the close exception onto the real one instead:

```java
try (var connection = dataSource.getConnection()) {
    return execute(connection);
}
```

### `return` inside `finally`

```java
try {
    return compute();
} finally {
    return fallback();      // silently discards compute()'s exception AND its result
}
```

### Exceptions as control flow

```java
try {
    return Integer.parseInt(input);
} catch (NumberFormatException e) {
    return 0;
}
```

A user typing "abc" is expected, not exceptional. Building the stack trace costs orders of magnitude
more than a check, and the happy path is now inside a `try`. Validate first, or return an `Optional`.

### `Optional.get()`

```java
Order order = repository.findById(id).get();
```

`NoSuchElementException`, with a message that names nothing. Every bit of the value of returning
`Optional` was in forcing the caller to confront the empty case, and this line declines to.

```java
Order order = repository.findById(id)
        .orElseThrow(() -> new OrderNotFoundException(id));
```

### `isPresent()` / `get()`

```java
Optional<Order> maybe = repository.findById(id);
if (maybe.isPresent()) {
    process(maybe.get());
}
```

This is the null check you were escaping, with an allocation on top. It is `maybe.ifPresent(this::process)`.

### `Optional` as a field or parameter

```java
public class Order {
    private Optional<Discount> discount;      // null Optional, empty Optional, present — three states
}

void apply(Optional<Discount> discount);      // every caller now allocates a wrapper to say "yes"
```

`Optional` is a return type. Fields hold the value or `null` (annotated `@Nullable`); parameters get an
overload.

### Returning `null` instead of an empty collection

```java
List<Order> findByCustomer(long id) {
    if (none) return null;                    // every caller, forever, must null-check
}
```

`return List.of();` — and now the caller just iterates.

### `Optional` wrapping a collection

```java
Optional<List<Order>> findAll();              // empty Optional, or Optional of empty list?
```

Two representations of nothing, and the caller has to handle both. Return `List<Order>`.

## Modern idioms

Each of these compiles, passes review, and is wrong. None of them is caught by a formatter, and most
are not caught by a linter.

### `default` in a switch over a sealed type

```java
sealed interface Shape permits Circle, Rectangle, Triangle {}

double area = switch (shape) {
    case Circle c    -> Math.PI * c.radius() * c.radius();
    case Rectangle r -> r.width() * r.height();
    default          -> 0;
};
```

The `default` looks like defensive programming. It is the opposite: it is the line that guarantees the
next variant — `Triangle`, added in six months by someone who has never read this file — silently gets
an area of zero instead of a compile error.

Delete the `default`. The switch still compiles, because the compiler can prove the three cases are
exhaustive; and it *stops* compiling the moment that stops being true, naming this exact line.

### A record that hands out its own mutable state

```java
public record Order(long id, List<Item> items) {}
```

The caller keeps their reference to the list and can mutate it after construction. Worse, `Order`'s
`hashCode` is derived from `items` — so an `Order` sitting in a `HashMap` becomes unfindable in the map
it is already in, because its hash changed underneath the bucket it was filed under.

```java
public record Order(long id, List<Item> items) {
    public Order {
        items = List.copyOf(items);
    }
}
```

### A record used as a JPA entity

```java
@Entity
public record Customer(@Id Long id, String name) {}       // does not work
```

JPA needs a no-arg constructor, non-final fields it can set reflectively, and a proxy it can subclass.
A record has none of these — it is final, its fields are final, and it has no no-arg constructor. And
an entity's identity is its ID, whereas a record's `equals` uses every component, so two loads of the
same row with a stale field are "different" customers.

Entities are mutable classes. Records are what you map them *to* on the way out. See
`spring-engineering/skills/spring-data-jpa/`.

### An `equals` that a subclass breaks

```java
@Override
public boolean equals(Object o) {
    if (o == null || getClass() != o.getClass()) return false;   // fine
    ...
}

@Override
public boolean equals(Object o) {
    if (!(o instanceof Order other)) return false;                // asymmetric under subclassing
    ...
}
```

The `instanceof` form is symmetric only when the class is `final`. For a non-final class, `a.equals(b)`
can be true while `b.equals(a)` is false — which breaks `List.contains`, `HashSet`, and every sort.

This is one of several reasons the answer is usually "make it a record", which is final by
construction.

### `Optional` as a field or a parameter

```java
public class Order {
    private Optional<Discount> discount;                  // a field that can be null OR empty
}

void apply(Optional<Discount> discount) { ... }           // now the caller must wrap
```

`Optional` was designed as a *return* type: a way to say "this lookup may find nothing" in the
signature. As a field it is not serializable, it costs an extra object, and it adds a third state
(`null` `Optional`) to the two you wanted. As a parameter it forces every caller to allocate a wrapper
to say "yes" — overload the method instead.

### `var` that hides the type the reader needed

```java
var result = repository.find(id);
```

If `find` returns `Optional<Order>`, that matters at every subsequent line, and the reader now has to
go look. `var` is a tool for removing *redundant* type names, not for removing type names.

### A guarded case with no unguarded partner

```java
double area = switch (shape) {
    case Circle c when c.radius() > 0 -> Math.PI * c.radius() * c.radius();
    case Rectangle r -> r.width() * r.height();
    case Triangle t  -> t.base() * t.height() / 2;
};                                                        // does not compile — and it is right not to
```

The compiler cannot prove `radius() > 0` covers every `Circle`, so the switch is not exhaustive. This
one at least fails loudly. The dangerous version is the same mistake with a `default` in it, which
compiles and sends every zero-radius circle down the wrong arm.

### Text blocks used to build SQL

```java
String sql = """
        SELECT * FROM orders WHERE customer = '%s'
        """.formatted(customerId);
```

A text block makes the injection *more* readable, not less real. The placeholder in a prepared
statement stays a placeholder:

```java
String sql = """
        SELECT * FROM orders WHERE customer = ?
        """;
```
