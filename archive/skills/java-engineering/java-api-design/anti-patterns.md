# Anti-patterns: API design

## `equals` without `hashCode`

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

## `hashCode` over mutable state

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

## An `equals` that a subclass makes asymmetric

```java
class Point           { public boolean equals(Object o) { return o instanceof Point p && ...; } }
class ColorPoint extends Point { /* adds color to equals */ }

point.equals(colorPoint);   // true
colorPoint.equals(point);   // false
```

`List.contains` now depends on comparison order. There is no fix that keeps both symmetry and a value
component added by a subclass — which is why value types are `final` (and records are final for you).

## `compareTo` inconsistent with `equals`

```java
Set<BigDecimal> hash = new HashSet<>(List.of(new BigDecimal("1.0"), new BigDecimal("1.00")));  // size 2
Set<BigDecimal> tree = new TreeSet<>(List.of(new BigDecimal("1.0"), new BigDecimal("1.00")));  // size 1
```

Same input, two collections, two different answers about what a duplicate is. When you write a
`compareTo`, make it agree with `equals` — and when you *use* `BigDecimal`, remember that the JDK's own
does not, which is why money is compared with `compareTo`.

## `compareTo` by subtraction

```java
public int compareTo(Order other) {
    return (int) (this.total - other.total);       // overflows; truncates; silently reverses the sort
}
```

`Integer.compare(a, b)`, or a `Comparator.comparing(...)` chain.

## Public fields

```java
public class Config {
    public int timeout;         // cannot validate, cannot log, cannot make lazy, cannot ever remove
}
```

Private field, and expose only what a caller genuinely needs.

## Leaking internal mutable state

```java
public List<Item> getItems() {
    return items;               // the caller can clear() your order's contents
}

public Order(List<Item> items) {
    this.items = items;         // the caller kept their reference and can mutate it later
}
```

Copy on the way in (`List.copyOf`), and return an unmodifiable view or a snapshot on the way out.

## Extending a class to reuse its code

```java
public class CountingList<E> extends ArrayList<E> {
    @Override public boolean add(E e)                        { count++; return super.add(e); }
    @Override public boolean addAll(Collection<? extends E> c) { count += c.size(); return super.addAll(c); }
}
```

`ArrayList.addAll` calls `add` internally, so every element is counted twice — and nothing in this file
reveals it. You are coupled to a superclass's undocumented implementation choices, which it may change
in any release. Compose: hold a `List`, delegate to it, count once.

## The telescoping constructor

```java
new Order(1, "SKU", 3, null, null, true, null);
```

Nobody can read that call site, and the compiler cannot tell you when two arguments of the same type are
swapped. A builder or named static factories.

## A `toString` that prints a secret

```java
public record Credentials(String user, String password) {}

log.info("authenticating {}", credentials);      // password is now in the log, forever
```

A record's generated `toString` includes every component. Override it on anything that holds a secret.

## A "just in case" public method

```java
public void reset() { ... }        // nothing calls it
```

Unused public API still has to be maintained, tested, and kept working — and once it ships, somebody
depends on it. Delete it; add it back when a caller exists.
