# Checklist: API design

Run before calling the code done.

## Surface

- [ ] Nothing is `public` that a caller outside the package does not need
- [ ] Every field is `private`
- [ ] Every class is `final`, or is deliberately designed for inheritance and documents what calls what
- [ ] No `protected` member exists without a considered subclassing contract
- [ ] No unused public method exists "just in case"
- [ ] Interfaces are small enough that an implementer is not burdened by methods their clients never call

## Values

- [ ] Every value type is immutable: `final` class, `final` fields, no setters, state at construction
- [ ] Every mutating operation returns a new instance rather than changing this one
- [ ] Anything with more than ~4 optional parameters has a builder that validates in `build()`
- [ ] Static factories are used where a name, a cached instance, or a subtype return would help
- [ ] Anything that could be a `record` is one

## Contracts

- [ ] `equals` and `hashCode` are overridden together, over exactly the same fields
- [ ] Every field in `hashCode` is immutable
- [ ] `equals` is symmetric — the class is `final`, or `equals` uses `getClass()` deliberately
- [ ] `compareTo` (if present) agrees with `equals`, and is built from `Comparator.comparing`, never subtraction
- [ ] `toString` is overridden, and prints no secret (including on records, whose generated one prints everything)
- [ ] Money is compared with `compareTo`, never `equals`

## Boundaries

- [ ] Every collection accepted at a public boundary is copied
- [ ] Every collection returned is unmodifiable (a view or a snapshot — chosen deliberately)
- [ ] No method returns a reference to internal mutable state

## Evolution

- [ ] No public method's parameter or return type changed (binary-incompatible, even when it widens)
- [ ] New interface methods are `default`, not abstract
- [ ] Removals are `@Deprecated(forRemoval = true)` first, with the replacement named in the Javadoc
- [ ] No overload pair differs only by types a caller could confuse (`int`/`Integer`)
