---
name: java-modern-idioms
description: Write modern Java (25 LTS) to a consistent standard — records for data, sealed interfaces for closed alternative sets, exhaustive pattern-matching switch with record deconstruction, enhanced instanceof, text blocks, var, and flexible constructor bodies. Use when asked to write or modernize a Java class, model a domain type or a closed set of variants, replace a visitor or an instanceof chain, refactor a builder or a DTO, or decide whether a Java language feature is safe to ship on the LTS.
---

# Modern Java Idioms

Produces Java that a compiler can check rather than a reviewer: data is a `record`, alternatives are a
`sealed interface`, and the `switch` over them is exhaustive — so adding a variant breaks the build at
every site that must handle it.

The rules are in `~/gitClones/dotclaude/customRepos/java-engineering/CLAUDE.md`. This skill is how to apply them to the language.

## Start here

1. **Data is a `record`.** Components are the identity. You get the constructor, accessors, `equals`,
   `hashCode`, and `toString`, and none of them can drift out of sync. `references/records.md`.
2. **A closed set of alternatives is a `sealed interface`.** Permitted implementations are records.
   This is what makes step 3 possible. `references/sealed-and-patterns.md`.
3. **Switch over the sealed type, exhaustively — no `default`.** A `default` arm defeats the whole
   mechanism: it silently absorbs the variant you add next year. Without it, the compiler names every
   site you forgot. `references/sealed-and-patterns.md`.
4. **Ship final features only.** Preview features compile to class files that no other JDK will load.
   The table below is what that excludes on Java 25.
5. **Check `anti-patterns.md`**, then run `checklist.md`.

## What you cannot ship on Java 25

`--enable-preview` is not a flag you turn on for production. It marks the class file with the exact
JDK version that produced it, and every other JDK refuses to load it — including the next patch
release. Treat the preview column as "read about it, do not depend on it".

| Feature | Status on Java 25 |
|---|---|
| Records, sealed types, pattern-matching `switch`, text blocks | **Final** — use freely |
| Virtual threads | **Final** (JEP 444, Java 21) |
| Stream gatherers | **Final** (JEP 485, Java 24) |
| Scoped values | **Final** (JEP 506) |
| Flexible constructor bodies | **Final** (JEP 513) |
| Module import declarations | **Final** (JEP 511) |
| Structured concurrency | **Preview** (JEP 505, fifth preview) — do not ship |
| Stable values | **Preview** (JEP 502) — do not ship |
| Primitive types in patterns | **Preview** (JEP 507) — do not ship |

## References

| File | Covers |
|---|---|
| `references/records.md` | Record semantics, compact constructors, validation, defensive copies, when a class still wins |
| `references/sealed-and-patterns.md` | `sealed`/`permits`, exhaustive `switch`, record deconstruction, guards, `instanceof` patterns |
| `references/syntax.md` | Text blocks, `var`, flexible constructor bodies, module imports, enhanced `for` |

## The three most often broken

**`default` in a switch over a sealed type.** It compiles, it looks defensive, and it converts the
one guarantee you sealed the type to get — *the compiler tells me where to handle the new variant* —
back into a silent runtime fallthrough. Omit `default` and let exhaustiveness do its job. If a real
catch-all is needed, match the base type explicitly so the intent is visible.
`references/sealed-and-patterns.md`.

**A record with a mutable component.** `record Order(List<Item> items)` hands out the caller's list
and lets them mutate your "immutable" value afterwards — and its `hashCode` changes while it sits in a
`HashMap`. Copy in the compact constructor (`items = List.copyOf(items)`). `references/records.md`.

**`var` where the type is the information.** `var result = service.process(input)` tells the reader
nothing. `var` earns its place when the right-hand side already names the type
(`var orders = new ArrayList<Order>()`); it costs the reader when the type is what they needed to know.
`references/syntax.md`.

## Verify

```bash
./mvnw -q test
grep -rn "default:" src/main --include=*.java     # inspect each: a default over a sealed type is a bug
grep -rn "enable-preview" pom.xml build.gradle*   # must be empty for anything you ship
```

The modernization is done when: every data carrier is a `record`, every closed variant set is a
`sealed interface` switched over without `default`, no record component is a mutable collection handed
in by a caller, and no preview feature is on the compile path.
