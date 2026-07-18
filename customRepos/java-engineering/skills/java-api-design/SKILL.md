---
name: java-api-design
description: Design Java classes and public APIs to a consistent standard — immutability by default, minimal visibility, static factories over telescoping constructors, correct equals/hashCode/Comparable contracts, interfaces kept small, and evolution without breaking callers. Use when asked to design or review a class, a public API, a library surface, a builder, or a value type; to decide what to expose; to implement equals, hashCode, compareTo, or toString; or to change an API without breaking its callers.
---

# Java API Design

Produces a surface you can live with: the smallest public API that does the job, immutable where it can
be, and contracts (`equals`, `hashCode`, `compareTo`) that hold under the collections and sorts the
JDK will put them through.

The rules are in `~/gitClones/dotclaude/customRepos/java-engineering/CLAUDE.md`. This skill is how to apply them.

## Start here

1. **Start private, widen on evidence.** Every `public` member is a promise you have to keep. A
   package-private class you can freely rewrite is worth more than a public one you cannot.
   `references/class-design.md`.
2. **Immutable unless it must change.** Fields `final`, no setters, state supplied at construction. A
   value that cannot change is thread-safe, cacheable, and safe as a map key.
   `references/class-design.md`.
3. **Name the constructor.** A static factory has a name (`Range.atLeast(3)`), can return a cached
   instance or a subtype, and does not collide with the next constructor of the same shape.
   `references/class-design.md`.
4. **`equals` and `hashCode` travel together**, over the same immutable fields, or `HashMap` silently
   loses your object. `compareTo` should agree with `equals`, or `TreeSet` disagrees with `HashSet`
   about what a duplicate is. `references/contracts.md`.
5. **Check `anti-patterns.md`**, then run `checklist.md`.

## References

| File | Covers |
|---|---|
| `references/class-design.md` | Visibility, immutability, static factories, builders, composition over inheritance, small interfaces |
| `references/contracts.md` | The `equals`/`hashCode`/`compareTo`/`toString` contracts and how they break |
| `references/evolution.md` | Changing an API without breaking callers: what is source- and binary-compatible |

## The three most often broken

**`equals` without `hashCode`.** They are one contract in two methods. Override `equals` alone and two
equal objects land in different `HashMap` buckets — so `map.get(key)` returns `null` for a key that is
demonstrably in the map. This is the single most expensive hour in Java debugging, and the reason
records exist. `references/contracts.md`.

**`hashCode` over a mutable field.** The hash is computed at insertion. Mutate a field it reads and the
object is filed in the bucket for its *old* hash — still in the collection, unreachable through it.
Hash over immutable fields only. `references/contracts.md`.

**Publishing a field you meant to keep.** A `public` field, a getter returning the internal list, or a
constructor that stores the caller's mutable argument all hand out a live handle to your state. Copy at
the boundary, in both directions. `references/class-design.md`.

## Verify

```bash
./mvnw -q test

# equals and hashCode must be overridden together
grep -rln "boolean equals(Object" src/main --include=*.java \
  | xargs -r grep -Ln "int hashCode()"      # any file listed here is the bug

grep -rn "public [A-Za-z<>]* [a-z][A-Za-z]*;" src/main --include=*.java   # public fields
```

The design is done when: nothing is `public` that did not need to be, every value type is immutable and
final, `equals`/`hashCode` are defined together over immutable state, `compareTo` agrees with `equals`,
and no method hands out a reference to internal mutable state.
