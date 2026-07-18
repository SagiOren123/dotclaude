---
name: java-collections-streams
description: Use Java collections and streams to a consistent standard — interface types in signatures, immutable List.of/Map.of constants, defensive copies at boundaries, streams for transformation and loops for side effects, correct Collectors and grouping, stream gatherers for custom intermediate steps, and parallel streams only where they pay. Use when asked to write or refactor a stream or a collection, group or aggregate data, pick a collection type, replace a loop with a stream, or fix a ConcurrentModificationException or a slow pipeline.
---

# Collections and Streams

Produces pipelines that say what they compute and collections that cannot be mutated behind your back:
interface types in signatures, immutable constants, a stream where there is a transformation and a loop
where there is a side effect.

The rules are in `~/gitClones/dotclaude/customRepos/java-engineering/CLAUDE.md`. This skill is how to apply them.

## Start here

1. **Declare the interface, construct the implementation.** `List<Order> orders = new ArrayList<>()`.
   The signature promises the least it can. `references/collections.md`.
2. **Constants are `List.of` / `Map.of` / `Set.of`.** Immutable, compact, and they reject `null` at
   construction instead of at a call site later. `references/collections.md`.
3. **A stream is a transformation.** Map, filter, reduce, collect. The moment the body is doing
   something *to the world* rather than *to the value*, a `for` loop says it better.
   `references/streams.md`.
4. **Copy at the boundary.** A collection you accept can be mutated by whoever handed it to you; a
   collection you return can be mutated by whoever gets it. `List.copyOf` on the way in,
   `Collections.unmodifiableList` or `.toList()` on the way out. `references/collections.md`.
5. **Check `anti-patterns.md`**, then run `checklist.md`.

## References

| File | Covers |
|---|---|
| `references/collections.md` | Choosing a type, immutable factories, defensive copies, `equals`/`hashCode` contracts, iteration and removal |
| `references/streams.md` | The pipeline shape, `Collectors`, grouping, `toList` vs `collect`, gatherers, parallel streams |

## The three most often broken

**`forEach` doing work a loop should own.** `stream().forEach(order -> repository.save(order))` is a
`for` loop that has been made harder to debug, impossible to `break` out of, and — if anyone ever makes
it parallel — unordered. Streams are for computing a value. Iterating to cause an effect is a loop.
`references/streams.md`.

**A "constant" that is mutable.** `static final List<String> ROLES = new ArrayList<>(...)` — `final`
protects the *reference*, not the list. Any caller can `ROLES.add(...)`, and now your constant is
whatever the last caller made it. `List.of(...)` is genuinely immutable.
`references/collections.md`.

**A parallel stream on the common pool.** `.parallelStream()` runs on a JVM-wide ForkJoinPool shared
with every other parallel stream in the process. One blocking call inside it starves unrelated code,
and for anything under ~10,000 elements the coordination overhead usually costs more than the
parallelism earns. Measure before you reach for it. `references/streams.md`.

## Verify

```bash
./mvnw -q test

grep -rn "static final List\|static final Map\|static final Set" src/main --include=*.java  # must use .of()
grep -rn "\.forEach(" src/main --include=*.java        # inspect each: is this a side effect? use a loop
grep -rn "parallelStream\|\.parallel()" src/main       # inspect each: measured, and non-blocking?
```

The data handling is done when: every signature names an interface, every constant collection is
immutable, every collection crossing a public boundary is copied, every stream computes a value, and
every `forEach` that causes an effect has become a loop.
