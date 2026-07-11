# The contracts

These are not style rules. The JDK's collections *assume* them, and when you break one, the collection
does not throw — it quietly gives you the wrong answer.

## `equals`

The contract, from `java.lang.Object`:

| Property | Meaning |
|---|---|
| Reflexive | `x.equals(x)` is true. |
| Symmetric | `x.equals(y)` iff `y.equals(x)`. |
| Transitive | `x.equals(y)` and `y.equals(z)` implies `x.equals(z)`. |
| Consistent | Repeated calls give the same answer, absent mutation. |
| Non-null | `x.equals(null)` is false, never an NPE. |

**Symmetry is what subclassing breaks.** With `instanceof` in a non-final class:

```java
class Point {
    public boolean equals(Object o) {
        if (!(o instanceof Point p)) return false;
        return x == p.x && y == p.y;
    }
}
class ColorPoint extends Point {
    public boolean equals(Object o) {
        if (!(o instanceof ColorPoint cp)) return false;
        return super.equals(o) && color == cp.color;
    }
}

point.equals(colorPoint);      // true  — Point's equals ignores color
colorPoint.equals(point);      // false — ColorPoint's equals requires a ColorPoint
```

Now `list.contains(x)` depends on which object the list happens to compare first. There is no way to
add a value component to a subclass and preserve symmetry — which is why the answer is a `final` class
(or a record), and composition rather than extension.

`getClass() != o.getClass()` restores symmetry but breaks substitutability: a subclass instance is never
equal to a superclass one, even when it adds nothing.

## `hashCode`

**Equal objects must have equal hash codes.** Unequal ones may collide (that is just a slower bucket).

Override `equals` without `hashCode` and you inherit `Object`'s identity hash. Two equal objects then
hash to different buckets:

```java
var a = new Point(1, 2);
var b = new Point(1, 2);
a.equals(b);                   // true

Set<Point> set = new HashSet<>();
set.add(a);
set.contains(b);               // false — different bucket, never even compared
map.get(b);                    // null, for a key that is "in" the map
```

Nothing throws. The set simply contains two objects it agrees are equal. Use `Objects.hash(x, y)`, over
**exactly the fields `equals` uses**.

**Hash only immutable fields.** The hash is computed when the object is inserted; mutate a field it
reads and the entry stays filed under the old hash, unreachable:

```java
var key = new MutableKey("a");
map.put(key, value);
key.setName("b");
map.get(key);                  // null — the entry is in the bucket for "a"
map.remove(key);               // fails too. The entry is now unreachable for the life of the map.
```

## `compareTo`

`compareTo` must be **consistent with `equals`**: `x.compareTo(y) == 0` should hold exactly when
`x.equals(y)`. Nothing enforces it, and sorted collections use `compareTo` *instead of* `equals`:

```java
// BigDecimal is the standard example — and it is inconsistent on purpose.
new BigDecimal("1.0").equals(new BigDecimal("1.00"));       // false — scale differs
new BigDecimal("1.0").compareTo(new BigDecimal("1.00"));    // 0     — same value

Set<BigDecimal> hash = new HashSet<>(...);   // treats them as two elements
Set<BigDecimal> tree = new TreeSet<>(...);   // treats them as one
```

The same two objects, two collections, two different notions of "duplicate". This is why money is
compared with `compareTo` (or AssertJ's `isEqualByComparingTo`) and never with `equals`.

Build comparators rather than writing the arithmetic:

```java
Comparator<Order> byTotalThenId = Comparator
        .comparing(Order::total)
        .thenComparing(Order::id);

orders.sort(byTotalThenId.reversed());
Comparator.comparing(Order::customer, Comparator.nullsFirst(naturalOrder()));
```

Never `return a.value() - b.value();` — it overflows for large or negative ints and silently reverses
the order. `Integer.compare(a, b)` does not.

## `toString`

Override it. The default (`com.example.Order@6d06d69c`) makes every log line and every failed
assertion useless.

Include what identifies the object; **exclude secrets**. A `toString` on a credentials class is how a
password reaches a log file:

```java
@Override
public String toString() {
    return "User[id=%d, email=%s, password=***]".formatted(id, email);
}
```

A record generates a `toString` over *all* components — which means a record holding a token or a
password prints it. Override it there too.

## The shortcut

Records generate `equals`, `hashCode`, and `toString` from the components, consistently, and are `final`
so the symmetry trap cannot arise. **Most classes that need these contracts should be records.** Hand-write
them only for entities (identity is the ID, not the state) and classes with hidden or lazy state — and
then run the checklist above deliberately.
