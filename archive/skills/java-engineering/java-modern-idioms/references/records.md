# Records

Source: JEP 395 (Records, final in Java 16); *Java Language Specification* §8.10.

A record is a transparent carrier for a fixed set of values. The components *are* the state, and the
compiler derives everything that follows from them.

## What you get for free

```java
public record Money(BigDecimal amount, Currency currency) {}
```

The compiler generates: a canonical constructor, an accessor per component (`amount()`, not
`getAmount()`), `equals` and `hashCode` over all components, and a `toString`.

That "for free" is the point. A hand-written value class puts `equals` and `hashCode` in the hands of
whoever adds the next field — and they will add it to one and not the other.

## Validate in the compact constructor

The compact constructor has no parameter list and no assignments; it runs before the fields are set,
and the parameters are in scope as mutable locals.

```java
public record Money(BigDecimal amount, Currency currency) {
    public Money {
        Objects.requireNonNull(amount, "amount");
        Objects.requireNonNull(currency, "currency");
        if (amount.scale() > currency.getDefaultFractionDigits()) {
            throw new IllegalArgumentException("amount has more precision than " + currency);
        }
    }
}
```

Assigning to the parameter normalizes the value that gets stored:

```java
public record Money(BigDecimal amount, Currency currency) {
    public Money {
        amount = amount.setScale(currency.getDefaultFractionDigits(), RoundingMode.HALF_UP);
    }
}
```

## Copy mutable components in, and out

A record is shallowly immutable. The *reference* is final; what it points at need not be.

```java
// Broken: the caller keeps a handle on the list and can mutate it afterwards.
public record Order(long id, List<Item> items) {}

List<Item> items = new ArrayList<>(List.of(item));
Order order = new Order(1, items);
items.clear();              // order.items() is now empty
```

The record's `hashCode` changes with the list — so an `Order` used as a `HashMap` key becomes
unfindable in the map it is already sitting in.

```java
public record Order(long id, List<Item> items) {
    public Order {
        items = List.copyOf(items);     // immutable snapshot; also rejects nulls
    }
}
```

`List.copyOf` returns the argument unchanged when it is already an immutable `List`, so the copy is
free in the common case. For an array component, clone in *and* out:

```java
public record Payload(byte[] bytes) {
    public Payload {
        bytes = bytes.clone();
    }

    @Override
    public byte[] bytes() {
        return bytes.clone();
    }
}
```

Note that a record with an array component gets an `equals` that compares array *references* — almost
never what you want. Prefer a `List<Byte>`, or override `equals`/`hashCode` with `Arrays.equals`.

## Static factories for meaning

The canonical constructor is positional and unnamed. When two components share a type, a static
factory says which is which:

```java
public record Range(int low, int high) {
    public static Range of(int low, int high) {
        if (low > high) throw new IllegalArgumentException("low > high");
        return new Range(low, high);
    }
    public static Range atLeast(int low) { return new Range(low, Integer.MAX_VALUE); }
}
```

## When a record is the wrong tool

- **The state must change.** A record models a value, not an entity with a lifecycle. A JPA entity is
  a mutable identity with a database-assigned key and a proxy — not a record.
- **The class has behavior and hidden state.** A record's state is public by construction.
- **You need inheritance.** Records are implicitly `final` and extend `java.lang.Record`.
- **The identity is one field, not all of them.** A record's `equals` uses every component. An entity
  whose identity is its ID needs a hand-written `equals`.

## Records in a domain

Records compose into the sealed hierarchies that `sealed-and-patterns.md` covers:

```java
public sealed interface Payment permits Card, Transfer, Cash {}

public record Card(String last4, YearMonth expiry) implements Payment {}
public record Transfer(String iban) implements Payment {}
public record Cash() implements Payment {}
```

A record implementing a sealed interface is the shape the rest of this package assumes.
