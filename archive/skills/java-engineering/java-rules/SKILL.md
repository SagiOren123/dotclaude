---
name: java-rules
description: "Non-negotiables for any Java code. Load before writing, changing, or reviewing it."
---

# Java Engineering

Non-negotiables for any Java code. These are defaults, not overrides: where the project's own config, its CLAUDE.md, or the user says otherwise, follow them and name the rule you are departing from.

## Baseline

- **Java 25 (LTS).** Released September 2025. Java 26 is a non-LTS interim release — target 25 unless the project says otherwise.
- **Ship final features only.** Preview features need `--enable-preview`, and a class file compiled with it refuses to load on any other JDK version. On Java 25 that rules out **structured concurrency** (JEP 505, still preview), **stable values** (JEP 502), and **primitive types in patterns** (JEP 507).
- Spring-specific concerns (DI, JPA, controllers, slices) live in the sibling `spring-engineering` package, not here.

## Types

- **Model data as a `record`.** It gives you the constructor, accessors, `equals`, `hashCode`, and `toString` that a hand-written class gets wrong.
- **Model a closed set of alternatives as a `sealed interface`.** The compiler then proves your `switch` is exhaustive — a new variant becomes a compile error at every site that must handle it, instead of a runtime surprise.
- Prefer immutability. A field is `final` unless it has a reason not to be. Return unmodifiable views, and copy incoming collections at the boundary.
- `equals` and `hashCode` are overridden together, from the same fields, and those fields are immutable.

## Nulls and absence

- **A method that may find nothing returns `Optional<T>`.** Fields, parameters, and collection elements do not — an empty collection is `List.of()`, never `null`.
- Never `Optional.get()` without `isPresent()`. Use `orElseThrow`, `orElse`, `map`.
- Validate arguments at public entry points — `Objects.requireNonNull` at the top of a constructor, not a `NullPointerException` three frames deep.

## Errors

- **Throw a specific exception, catch a specific exception.** `catch (Exception e)` swallows `InterruptedException` and every bug you have not written yet.
- An exception carries the context needed to act on it. `throw new OrderNotFoundException(id)`, not `throw new RuntimeException("error")`.
- **An empty `catch` block is a bug.** If a failure is genuinely ignorable, say so in a comment and log it.
- Close resources with try-with-resources. A `finally` block that closes is a `finally` block that swallows the real exception.

## Collections and streams

- Program to the interface (`List`, `Map`), construct with the implementation.
- `List.of()` / `Map.of()` for constants — immutable, and they reject `null` early.
- A stream is for a transformation, not a loop with extra steps. Reach for a `for` loop when it reads better, and never for a side effect inside `forEach` that a loop should own.
- `stream().toList()` for an unmodifiable result; `collect(toCollection(...))` only when you need a specific mutable type.

## Concurrency

- **Virtual threads for blocking I/O, platform threads for CPU-bound work.** A virtual thread is cheap to create and cheap to block — pool it and you have thrown away the point.
- **`synchronized` no longer pins a virtual thread** (JEP 491, Java 24). The old advice to replace it with `ReentrantLock` is obsolete; a native frame or a class initializer still pins.
- Shared mutable state is guarded, immutable, or a concurrent collection — pick one deliberately. `volatile` publishes a value; it does not make a compound action atomic.
- **Scoped values, not `ThreadLocal`** (JEP 506, final in 25) for passing context down a call chain.
- Never swallow `InterruptedException`. Restore the flag with `Thread.currentThread().interrupt()` or let it propagate.

## Style

- Name for the reader: a variable says what it holds, a method says what it does. `var` where the type is obvious from the right-hand side, an explicit type where it is not.
- A method does one thing and fits on a screen. A class has one reason to change.
- Tests are JUnit 5 with AssertJ assertions. For Spring applications, the slice discipline is in `spring-engineering/skills/spring-testing/`.

## Where the reasoning lives

Rules above are terse on purpose. The authority and the exact wording behind each:

| Need | Skill |
|---|---|
| Records, sealed types, pattern matching, `switch`, text blocks, what is still preview | the `java-modern-idioms` skill |
| Class and API design, immutability, `equals`/`hashCode`, static factories, builders | the `java-api-design` skill |
| Collections, streams, gatherers, when a loop beats a stream | the `java-collections-streams` skill |
| Exceptions, `Optional`, null-safety, try-with-resources | the `java-errors-nullability` skill |
| Virtual threads, pinning, executors, scoped values, shared state | the `java-concurrency` skill |
| Spring DI, JPA, controllers, security, slice tests | sibling `spring-engineering` package |
