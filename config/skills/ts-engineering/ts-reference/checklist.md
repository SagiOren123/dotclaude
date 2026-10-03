# Reference Lookup Checklist

Before stating a TypeScript rule as fact, confirm it against the right source.

- [ ] **Compiler flag** (what it does, its default) → the TSConfig Reference
      (<https://www.typescriptlang.org/tsconfig>), not memory. Note the version it was introduced in.
- [ ] **Language semantics** (what a type means, how narrowing behaves) → the Handbook / the compiler.
      Reproduce it in a scratch file if unsure.
- [ ] **Utility type** at an edge case → read its one-line definition
      (`references/utility-types.md`). Remember `Omit` does not key-check; `Readonly`/`Partial` are shallow.
- [ ] **Applied idiom** (annotate vs infer, `satisfies` vs `as`, deriving) → *Total TypeScript*
      chapter (`references/total-typescript.md`), paired with the Handbook mechanism behind it.
- [ ] **"`strict` turns that on"** → check the split: `strict` excludes `noUncheckedIndexedAccess`,
      `noImplicitOverride`, `exactOptionalPropertyTypes`, `noImplicitReturns`.
- [ ] **Version-specific claim** (e.g. `erasableSyntaxOnly`, native 7.0 port) → the release notes
      (<https://www.typescriptlang.org/docs/handbook/release-notes/overview.html>).
