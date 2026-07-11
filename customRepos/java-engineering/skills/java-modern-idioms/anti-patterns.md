# Anti-patterns: modern Java idioms

Each of these compiles, passes review, and is wrong. None of them is caught by a formatter, and most
are not caught by a linter.

## `default` in a switch over a sealed type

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

## A record that hands out its own mutable state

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

## A record used as a JPA entity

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

## An `equals` that a subclass breaks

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

## `Optional` as a field or a parameter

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

## `var` that hides the type the reader needed

```java
var result = repository.find(id);
```

If `find` returns `Optional<Order>`, that matters at every subsequent line, and the reader now has to
go look. `var` is a tool for removing *redundant* type names, not for removing type names.

## A guarded case with no unguarded partner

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

## Text blocks used to build SQL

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
