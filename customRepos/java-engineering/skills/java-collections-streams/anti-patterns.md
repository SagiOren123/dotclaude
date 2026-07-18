# Anti-patterns: collections and streams

## `stream().forEach()` as a loop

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

## Mutating an external list from a pipeline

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

## The mutable "constant"

```java
public static final List<String> ROLES = new ArrayList<>(List.of("USER", "ADMIN"));
```

`final` freezes the reference, not the contents. Any code anywhere can `ROLES.add("ROOT")`, and every
subsequent reader sees it. `public static final List<String> ROLES = List.of("USER", "ADMIN");`

## Leaking the internal collection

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

## Removing while iterating

```java
for (Order order : orders) {
    if (order.isCancelled()) {
        orders.remove(order);      // ConcurrentModificationException, on a single thread
    }
}
```

`orders.removeIf(Order::isCancelled);`

## `toMap` on data with duplicate keys

```java
Map<String, Order> bySku = orders.stream()
        .collect(toMap(Order::sku, identity()));       // IllegalStateException on the second dupe
```

The throw is the right default — it caught an assumption you did not know you were making. Decide what
duplicates mean, then say so: `toMap(Order::sku, identity(), (a, b) -> b)` for last-wins, or group
instead: `groupingBy(Order::sku)`.

## `parallelStream()` because it sounds faster

```java
orders.parallelStream().map(this::callPricingService).toList();
```

Two bugs. The common ForkJoinPool is JVM-wide, so a blocking HTTP call in there starves every other
parallel stream in the process. And parallelism has a break-even — under ~10k elements of cheap work,
the splitting and merging cost more than they save.

Blocking I/O over a collection is a virtual-thread job (see `~/gitClones/dotclaude/customRepos/java-engineering/skills/java-concurrency/`), not a parallel
stream.

## `Collectors.summingDouble` on money

```java
double total = orders.stream().collect(summingDouble(o -> o.total().doubleValue()));
```

`double` cannot represent `0.1`. Sum `BigDecimal` with `BigDecimal::add`:

```java
BigDecimal total = orders.stream()
        .map(Order::total)
        .reduce(BigDecimal.ZERO, BigDecimal::add);
```

## A mutable object as a map key

```java
var key = new MutableKey("a");
map.put(key, value);
key.setName("b");
map.get(key);        // null: the entry is filed under the old hash
```

The entry is still in the map, in the bucket for the old hash, unreachable. Keys are immutable —
use a record.

## Boxing a whole stream to sum it

```java
int total = orders.stream().map(Order::quantity).reduce(0, Integer::sum);   // boxes every element
int total = orders.stream().mapToInt(Order::quantity).sum();                // does not
```

## `LinkedList`

```java
List<Order> queue = new LinkedList<>();
```

It loses to `ArrayList` on iteration and indexing (pointer chasing, no cache locality) and to
`ArrayDeque` on queue operations. There is essentially no workload where it is the right choice.
