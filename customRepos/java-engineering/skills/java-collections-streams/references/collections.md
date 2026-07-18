# Collections

## Choosing a type

| Need | Type | Note |
|---|---|---|
| Ordered, indexed, duplicates allowed | `ArrayList` | The default `List`. |
| Frequent insert/remove at the ends, no indexing | `ArrayDeque` | Beats `LinkedList` at everything; `LinkedList` is essentially never the right answer. |
| Unique elements, no order | `HashSet` | Needs a correct `hashCode`. |
| Unique, insertion-ordered | `LinkedHashSet` | Predictable iteration — worth it for reproducible output. |
| Unique, sorted | `TreeSet` | Needs `Comparable` or a `Comparator`. |
| Key → value | `HashMap` | The default `Map`. |
| Key → value, insertion-ordered | `LinkedHashMap` | Also an LRU cache, via `removeEldestEntry`. |
| Key → value, sorted / range queries | `TreeMap` | `headMap`, `tailMap`, `floorKey`. |
| Concurrent access | `ConcurrentHashMap` | See `../~/gitClones/dotclaude/customRepos/java-engineering/skills/java-concurrency/`. |
| Enum keys | `EnumMap` / `EnumSet` | An array underneath. Faster and smaller than a `HashMap` — use them. |

## Interface in the signature, implementation in the constructor

```java
public List<Order> findAll() { ... }              // callers depend on List, not ArrayList
private final Map<Long, Order> cache = new HashMap<>();
```

Returning `ArrayList` freezes your ability to change your mind, and tells the caller something they
should not be relying on.

The exception: when the *behavior* is the contract, say so. A method that genuinely requires ordering
should return `SequencedCollection` or `NavigableMap`, because that guarantee is what the caller needs.

## Immutable factories

```java
List<String> roles = List.of("ADMIN", "USER");
Map<String, Integer> limits = Map.of("free", 10, "pro", 1000);
Set<Status> open = Set.of(Status.NEW, Status.PENDING);
```

These are genuinely immutable — `add` throws `UnsupportedOperationException` — and they **reject
`null`** at construction, which turns a lurking NPE into an immediate one.

`Map.of` takes at most 10 pairs; beyond that, `Map.ofEntries(entry(k, v), ...)`.

`final` on a mutable collection is a trap:

```java
// The reference is constant. The contents are anybody's.
private static final List<String> ROLES = new ArrayList<>(List.of("ADMIN"));
ROLES.add("ROOT");        // compiles, runs, and your "constant" now says something else
```

## Copies at the boundary

A collection is a shared mutable object. Passing one is handing over a live handle.

```java
public final class Order {
    private final List<Item> items;

    public Order(List<Item> items) {
        this.items = List.copyOf(items);          // in: the caller cannot mutate our state afterwards
    }

    public List<Item> items() {
        return items;                              // out: already immutable, safe to hand back
    }
}
```

`List.copyOf` returns the argument as-is when it is already an immutable `List`, so this is free in the
common case.

When the internal collection must stay mutable, wrap on the way out:

```java
private final List<Item> items = new ArrayList<>();

public List<Item> items() {
    return Collections.unmodifiableList(items);   // a *view*: reflects later internal changes,
}                                                  // but the caller cannot mutate it
```

`unmodifiableList` is a view, not a snapshot — the caller sees your later additions. `List.copyOf(items)`
is a snapshot. Choose deliberately.

## Removal during iteration

```java
for (Order order : orders) {
    if (order.isCancelled()) {
        orders.remove(order);          // ConcurrentModificationException
    }
}
```

The name lies — no concurrency is involved. The iterator noticed the collection changed underneath it.

```java
orders.removeIf(Order::isCancelled);   // the answer, and it reads better
```

Or an explicit `Iterator` when the condition is complex:

```java
for (var it = orders.iterator(); it.hasNext(); ) {
    if (it.next().isCancelled()) {
        it.remove();
    }
}
```

## `hashCode` and mutable keys

A key's hash is computed when it is inserted. Mutate a field that `hashCode` reads, and the object is
now filed in the wrong bucket:

```java
var key = new MutableKey("a");
map.put(key, value);
key.setName("b");
map.get(key);          // null — the object is in the map, in the bucket for "a"
```

Keys are immutable. This is the strongest reason to use a `record` as a map key — and the reason a
record with a mutable component (see `../~/gitClones/dotclaude/customRepos/java-engineering/skills/java-modern-idioms/references/records.md`) is a bug.

## Sequenced collections (Java 21+)

`SequencedCollection` gives every ordered collection the same first/last vocabulary:

```java
list.getFirst();      list.getLast();
list.addFirst(x);     list.addLast(x);
list.reversed();      // a view, not a copy
```

This replaces `list.get(0)`, `list.get(list.size() - 1)`, and the `LinkedList`-only methods people
reached for. `LinkedHashMap` gets `firstEntry`/`lastEntry`; `LinkedHashSet` and `TreeSet` get the same
treatment.
