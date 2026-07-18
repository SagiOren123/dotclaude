---
name: java-errors-nullability
description: Handle errors and absence in Java to a consistent standard — specific exceptions that carry context, catches narrowed to what the code can actually handle, try-with-resources, Optional as a return type only, and empty collections instead of null. Use when asked to add error handling, design an exception type, decide between checked and unchecked, handle or wrap a failure, close a resource, use Optional, or fix a NullPointerException.
---

# Errors and Nullability

Produces failures you can act on: an exception that names what went wrong and carries the identifier
you need to investigate, a resource that closes even when the body throws, and an absence that the
type system announces rather than a `NullPointerException` three frames deep.

The rules are in `~/gitClones/dotclaude/customRepos/java-engineering/CLAUDE.md`. This skill is how to apply them.

## Start here

1. **Throw a specific exception, carrying context.** `OrderNotFoundException(id)`, not
   `RuntimeException("error")`. The exception's *type* is how a caller decides what to do; its *fields*
   are how a human debugs it. `references/exceptions.md`.
2. **Catch what you can handle.** A `catch` block that cannot do anything useful with the exception
   should not exist — let it propagate to the layer that can. `references/exceptions.md`.
3. **Close with try-with-resources.** A `finally` that closes is a `finally` that can throw *during*
   the failure and replace the real exception with a meaningless one. `references/exceptions.md`.
4. **`Optional` is a return type.** A lookup that may find nothing returns `Optional<T>`. Fields,
   parameters, and collection elements never do — an empty collection is `List.of()`.
   `references/optional-and-null.md`.
5. **Check `anti-patterns.md`**, then run `checklist.md`.

## References

| File | Covers |
|---|---|
| `references/exceptions.md` | Checked vs unchecked, designing an exception type, wrapping, try-with-resources, suppression |
| `references/optional-and-null.md` | `Optional` as a return type, the API that makes it worth it, JSpecify annotations, defensive checks |

## The three most often broken

**`catch (Exception e)`.** It catches the `InterruptedException` that was cancelling you, the
`NullPointerException` that is your bug, and the `OutOfMemoryError`'s wrapper — and it treats them all
as the network blip you had in mind. Catch the exception you can actually handle, and let the rest
travel. `references/exceptions.md`.

**The swallowed exception.** `catch (IOException e) { }` — or `e.printStackTrace()`, which is the same
thing with a receipt. The method returns normally, the caller proceeds on data that was never loaded,
and the failure surfaces somewhere unrelated an hour later. If a failure is genuinely ignorable, log it
and say in a comment why. `references/exceptions.md`.

**`optional.get()`.** It throws `NoSuchElementException` — which is `NullPointerException` with extra
steps and a worse message. The whole reason to return an `Optional` is to make the caller confront the
empty case: `orElseThrow(() -> new OrderNotFoundException(id))`, `orElse`, `map`.
`references/optional-and-null.md`.

## Verify

```bash
./mvnw -q test

grep -rn "catch (Exception\|catch (Throwable" src/main --include=*.java   # must be empty
grep -rn "printStackTrace" src/main --include=*.java                       # must be empty
grep -rn "\.get()" src/main --include=*.java                               # inspect each Optional.get
grep -rnE "private Optional|Optional<[^>]+> [a-z]+\)" src/main             # Optional as a field or a parameter
```

Error handling is done when: every caught exception is one this code can act on, every resource closes
in a try-with-resources, every failure carries the identifier needed to investigate it, and no
`Optional` appears anywhere but a return type.
