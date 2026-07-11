# Checklist: modern Java idioms

Run before calling the code done.

## Types

- [ ] Every data carrier is a `record`, not a class with hand-written `equals`/`hashCode`
- [ ] No record component is a caller-supplied mutable collection or array without a copy in the compact constructor
- [ ] Every record with an array component overrides `equals`/`hashCode` (the generated ones compare references) — or uses a `List` instead
- [ ] Nothing that needs a lifecycle, a proxy, or ID-based identity is a record (entities are classes)
- [ ] Every closed set of alternatives is a `sealed interface`, and its permitted types are records

## Pattern matching

- [ ] No `switch` over a sealed type or an enum has a `default` arm
- [ ] Every guarded (`when`) case has an unguarded partner for the same type
- [ ] Guarded cases appear before the unguarded case they refine
- [ ] `null` is handled with `case null` or deliberately left to throw
- [ ] `instanceof` with a cast on the next line has been replaced by an `instanceof` pattern
- [ ] Where every switch arm just delegates to the variant, the operation has been moved onto the interface instead

## Syntax

- [ ] Every `var` sits beside a right-hand side that names the type
- [ ] No `var x = new ArrayList<>()` (infers `ArrayList<Object>`)
- [ ] Multi-line strings are text blocks; none of them interpolates user input into SQL
- [ ] Constructor validation runs before `super(...)` where that reads better (Java 25)

## Shipping

- [ ] `--enable-preview` appears nowhere in the build
- [ ] No structured concurrency, stable values, or primitive-type patterns on the compile path (all preview on 25)
- [ ] The release target is 25, and the class files load on a stock JDK 25
