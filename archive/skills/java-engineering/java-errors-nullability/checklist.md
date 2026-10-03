# Checklist: errors and nullability

Run before calling the code done.

## Exceptions

- [ ] No `catch (Exception e)` or `catch (Throwable t)` outside a deliberate top-level keep-running loop
- [ ] Every `catch` block does something the caller could not: fall back, retry, add context, decide
- [ ] No empty `catch` block, and no `printStackTrace()`
- [ ] Every wrapped exception passes the cause (`new XException(msg, e)`)
- [ ] Every custom exception carries the identifier needed to investigate it, with an accessor
- [ ] Unchecked by default; a checked exception exists only where a caller will really write a `catch`
- [ ] No exception used for an expected outcome (parsing user input, a missing key)
- [ ] No `return` or `throw` inside a `finally`

## Resources

- [ ] Every `AutoCloseable` is opened in a try-with-resources, not closed in a `finally`
- [ ] Every `ExecutorService` is closed (its `close()` awaits termination)

## Absence

- [ ] `Optional` appears only as a return type — never a field, parameter, or collection element
- [ ] No `Optional.get()`; every unwrap is `orElseThrow`, `orElse`, `orElseGet`, `map`, or `ifPresent`
- [ ] No `isPresent()` / `get()` pair where a `map` or `ifPresent` says it directly
- [ ] `orElseGet` (not `orElse`) wherever the default is expensive to construct
- [ ] Every collection-returning method returns `List.of()` rather than `null`
- [ ] Public constructors and entry points `requireNonNull` their arguments
- [ ] If the codebase uses JSpecify: the package is `@NullMarked` and every nullable type says `@Nullable`
