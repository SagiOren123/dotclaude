# Optional and null

## `Optional` is a return type

It was added to say one thing in a signature: **this lookup may find nothing, and you must deal with
that.** Everywhere else it costs more than it gives.

```java
Optional<Order> findById(long id);        // good — the caller cannot ignore the empty case
```

**Not a field.** It is not `Serializable`, it adds an allocation per instance, and it gives you a third
state: the field itself can be `null`, so now you have `null`, `Optional.empty()`, and present.

```java
private Optional<Discount> discount;      // is a null discount different from an empty one?
```

**Not a parameter.** It forces every caller to allocate a wrapper just to say "yes, I have one".
Overload instead:

```java
void apply(Optional<Discount> discount);          // every caller writes Optional.of(...)

void apply(Discount discount);                    // overload
void apply();
```

**Not a collection element, and not a collection.** The empty case is already representable:
`List.of()`. `Optional<List<Order>>` makes the caller check two kinds of nothing.

## Use it, do not unwrap it

```java
// Pointless: the same NPE with a longer name.
Order order = repository.findById(id).get();      // NoSuchElementException

// The point:
Order order = repository.findById(id)
        .orElseThrow(() -> new OrderNotFoundException(id));

BigDecimal total = repository.findById(id)
        .map(Order::total)
        .orElse(BigDecimal.ZERO);

repository.findById(id).ifPresentOrElse(
        this::process,
        () -> log.info("no order {}", id));
```

If you find yourself writing `if (opt.isPresent()) { opt.get() ... }`, you have rebuilt the null check
you were trying to escape, and paid an allocation for it. That shape is a `map`/`ifPresent`.

`orElseGet(supplier)` over `orElse(value)` when the default is expensive to build — `orElse`'s argument
is evaluated whether or not it is needed.

## Nulls at the boundary

`null` is legitimate *inside* a method and at the edges of libraries you do not control. What matters
is that it never crosses one of your own APIs silently.

```java
public Order(long id, String sku) {
    this.id = id;
    this.sku = Objects.requireNonNull(sku, "sku");     // fail here, with a name...
}
```

...rather than three frames later on `sku.trim()`, in a stack trace that does not say which `sku`.

Java's helpful NPE messages (on by default since 14) do name the expression, which narrows the
diagnosis — but a `requireNonNull` at the entry point still fails *at the boundary that was violated*,
which is a different and better place.

Return an empty collection, never `null`:

```java
List<Order> findByCustomer(long id) {
    return results == null ? List.of() : results;      // never make the caller check
}
```

A `null` collection propagates a null check into every caller, forever, and one of them will forget.

## JSpecify: null-safety the tools can check

Spring Framework 7 and a growing set of libraries annotate with [JSpecify](https://jspecify.dev). The
convention is **non-null by default**, declared once per package:

```java
// package-info.java
@NullMarked
package com.example.orders;

import org.jspecify.annotations.NullMarked;
```

Inside a `@NullMarked` scope, every type is non-null unless marked otherwise:

```java
Order find(long id);                  // never returns null
@Nullable Order findOrNull(long id);  // may return null — and the tools now know
```

This is what lets a static analyzer (NullAway, IntelliJ, the Kotlin compiler consuming your jar) find
the NPE before you run it. It is a *documentation* system with teeth: the annotations do nothing at
runtime.

`@Nullable` on a return type and `Optional` overlap. Pick one per codebase and be consistent; `Optional`
reads better in a fluent chain, `@Nullable` costs no allocation and works on fields and parameters where
`Optional` must not go.

## `Objects` utilities

```java
Objects.requireNonNull(sku, "sku");                  // throws NPE with a message
Objects.requireNonNullElse(nickname, "anonymous");   // a default, no Optional needed
Objects.equals(a, b);                                // null-safe equals
Objects.hash(a, b, c);                               // null-safe hashCode
Objects.toString(value, "n/a");
```

`requireNonNullElse` is the right tool for "use this if it is there, otherwise a default" on a value
you already hold — wrapping it in an `Optional` first is a detour.
