# Checklist: collections and streams

Run before calling the code done.

## Collections

- [ ] Every signature declares an interface (`List`, `Map`, `Set`), not an implementation
- [ ] Every constant collection is `List.of` / `Map.of` / `Set.of`, not a `final` mutable one
- [ ] Every collection accepted at a public boundary is copied (`List.copyOf`)
- [ ] Every collection returned from a public boundary is unmodifiable (a view or a snapshot — chosen deliberately)
- [ ] No collection-returning method returns `null`
- [ ] Every map key is immutable (a record, a `String`, an enum) — nothing whose `hashCode` can change
- [ ] `EnumMap` / `EnumSet` wherever the keys are an enum
- [ ] No `LinkedList` (use `ArrayList`, or `ArrayDeque` for a queue)
- [ ] Removal during iteration uses `removeIf` or an explicit `Iterator`

## Streams

- [ ] Every stream produces a value; no `forEach` performs I/O, mutation, or logging
- [ ] No pipeline mutates a collection declared outside it
- [ ] `.toList()` rather than `collect(toList())`, unless the caller needs a mutable result
- [ ] Every `toMap` either cannot have duplicate keys, or passes a merge function on purpose
- [ ] Numeric aggregation uses `mapToInt`/`mapToLong` (no boxing), and money uses `BigDecimal::add`
- [ ] Every `parallelStream()` / `.parallel()` was measured, is non-blocking, and has a splittable source
- [ ] Batching uses `Gatherers.windowFixed` rather than a hand-rolled index loop
- [ ] No stream is consumed twice
