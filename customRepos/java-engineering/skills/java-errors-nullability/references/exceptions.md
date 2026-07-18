# Exceptions

## Design the type, not the message

An exception's type is a routing decision the caller makes with `catch`. Its fields are the evidence a
human needs at 3am. A message string is neither.

```java
// Useless: the caller can only catch "everything", and the log says nothing actionable.
throw new RuntimeException("order not found");

// Useful: catchable by type, and it carries the id.
public class OrderNotFoundException extends RuntimeException {
    private final long orderId;

    public OrderNotFoundException(long orderId) {
        super("Order not found: " + orderId);
        this.orderId = orderId;
    }

    public long orderId() {
        return orderId;
    }
}
```

The accessor matters: a `@RestControllerAdvice` (or any handler) can put `orderId` into a structured
error response without regex-ing it back out of the message.

## Checked or unchecked

| Kind | Extends | Use when |
|---|---|---|
| **Unchecked** | `RuntimeException` | The default. A caller *cannot* reasonably recover: a bug, a violated precondition, a missing row, a downstream 500. |
| **Checked** | `Exception` | A caller can plausibly do something else: retry, fall back, ask the user. Rare in practice. |

The honest test: **will the immediate caller write a meaningful `catch`?** If the only thing every
caller will do is add `throws` and pass it upward, the checked-ness is pure ceremony — and it is the
reason `catch (Exception e) { throw new RuntimeException(e); }` litters codebases.

Modern Java leans unchecked. Spring, JPA, and most libraries made the same call.

## Wrap with the cause, always

```java
try {
    return mapper.readValue(json, Order.class);
} catch (JsonProcessingException e) {
    throw new InvalidOrderException("malformed order payload", e);   // e is the cause
}
```

Dropping the cause (`new InvalidOrderException("malformed")`) deletes the stack trace that says *which
field* on *which line* failed to parse. The wrapped exception is then a dead end in the log.

Wrap to change the *abstraction level* — a persistence failure becoming a domain failure — not to
rename the exception you just caught.

## Catch only what you handle

```java
// The catch does nothing the caller could not do better. Delete it.
try {
    return repository.find(id);
} catch (DataAccessException e) {
    throw e;
}

// The catch adds something: a fallback, a retry, context, a decision.
try {
    return pricing.quote(order);
} catch (PricingUnavailableException e) {
    log.warn("pricing unavailable for order {}, using list price", order.id(), e);
    return listPrice(order);
}
```

A `catch` block that cannot do any of those things is a place where information goes to die.

## Never catch `Exception` or `Throwable`

`catch (Exception e)` also catches:

- **`InterruptedException`** — the cancellation signal. Swallowing it hangs your shutdown (see
  `../~/gitClones/dotclaude/customRepos/java-engineering/skills/java-concurrency/references/shared-state.md`).
- **`NullPointerException`, `ClassCastException`, `IllegalStateException`** — your own bugs, now
  silently converted into a log line and a fallback value, so the bug ships.

`catch (Throwable t)` additionally catches `OutOfMemoryError` and `StackOverflowError`, where "handle
it" is not a thing you can do.

The single legitimate exception: a top-level loop (a worker, a request dispatcher) whose job is to keep
running. Catch, log with the full stack, and continue — and even there, re-interrupt on
`InterruptedException`.

## try-with-resources

```java
try (var connection = dataSource.getConnection();
     var statement = connection.prepareStatement(SQL)) {
    return execute(statement);
}
```

Resources close in reverse order, and — the part `finally` gets wrong — if the *body* throws and the
*close* also throws, the body's exception is the one that propagates and the close's exception is
attached to it as **suppressed** (`e.getSuppressed()`). Written by hand:

```java
// Broken: if the body throws AND close() throws, close()'s exception wins and the real one is gone.
Connection connection = dataSource.getConnection();
try {
    return execute(connection);
} finally {
    connection.close();
}
```

You lose the exception that explains the failure and keep the one that says "socket already closed".
This is the single best argument for the construct.

Anything `AutoCloseable` works, including an `ExecutorService` (whose `close()` awaits termination).

## Do not use exceptions for control flow

```java
try {
    return Integer.parseInt(input);
} catch (NumberFormatException e) {
    return 0;                          // an expected, routine outcome — not exceptional
}
```

Filling in a stack trace costs far more than a check, and the intent is buried. Validate, or return an
`Optional`. Exceptions are for the paths you did not plan for.

## `finally` must not return or throw

```java
try {
    return compute();
} finally {
    return fallback();      // discards compute()'s result AND any exception it threw
}
```

A `return` in a `finally` swallows the exception from the `try` silently. Some compilers warn; the JVM
does not care.
