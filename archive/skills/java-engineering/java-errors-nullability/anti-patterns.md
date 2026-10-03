# Anti-patterns: errors and nullability

## `catch (Exception e)`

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

## The swallowed exception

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

## Wrapping without the cause

```java
} catch (SQLException e) {
    throw new RepositoryException("query failed");     // where did e go?
}
```

The stack trace that names the constraint, the column, and the line is gone. Pass the cause:
`new RepositoryException("query failed", e)`.

## `finally` that closes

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

## `return` inside `finally`

```java
try {
    return compute();
} finally {
    return fallback();      // silently discards compute()'s exception AND its result
}
```

## Exceptions as control flow

```java
try {
    return Integer.parseInt(input);
} catch (NumberFormatException e) {
    return 0;
}
```

A user typing "abc" is expected, not exceptional. Building the stack trace costs orders of magnitude
more than a check, and the happy path is now inside a `try`. Validate first, or return an `Optional`.

## `Optional.get()`

```java
Order order = repository.findById(id).get();
```

`NoSuchElementException`, with a message that names nothing. Every bit of the value of returning
`Optional` was in forcing the caller to confront the empty case, and this line declines to.

```java
Order order = repository.findById(id)
        .orElseThrow(() -> new OrderNotFoundException(id));
```

## `isPresent()` / `get()`

```java
Optional<Order> maybe = repository.findById(id);
if (maybe.isPresent()) {
    process(maybe.get());
}
```

This is the null check you were escaping, with an allocation on top. It is `maybe.ifPresent(this::process)`.

## `Optional` as a field or parameter

```java
public class Order {
    private Optional<Discount> discount;      // null Optional, empty Optional, present — three states
}

void apply(Optional<Discount> discount);      // every caller now allocates a wrapper to say "yes"
```

`Optional` is a return type. Fields hold the value or `null` (annotated `@Nullable`); parameters get an
overload.

## Returning `null` instead of an empty collection

```java
List<Order> findByCustomer(long id) {
    if (none) return null;                    // every caller, forever, must null-check
}
```

`return List.of();` — and now the caller just iterates.

## `Optional` wrapping a collection

```java
Optional<List<Order>> findAll();              // empty Optional, or Optional of empty list?
```

Two representations of nothing, and the caller has to handle both. Return `List<Order>`.
