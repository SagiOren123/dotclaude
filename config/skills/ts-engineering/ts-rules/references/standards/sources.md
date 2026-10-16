# Sources

Which source is authoritative for which question, and the check to run before stating a TypeScript
rule as fact. They overlap but do not conflict, because each owns a different question.

| Source | Authoritative for | Where |
|---|---|---|
| **TypeScript Handbook** | Language semantics — what a type means, how narrowing works, what a generic infers. When behavior is in question, the Handbook and the compiler win. | <https://www.typescriptlang.org/docs/handbook/intro.html>, map: [handbook.md](handbook.md) |
| **TSConfig Reference** | What each compiler flag does, and its default. The only place to confirm either; do not describe a flag from memory. | <https://www.typescriptlang.org/tsconfig> |
| **Release notes** | Which version introduced, changed, deprecated, or removed a feature or flag (6.0 changed many defaults; 7.0 removed what 6.0 deprecated). | <https://www.typescriptlang.org/docs/handbook/release-notes/overview.html> |
| ***Total TypeScript: The Essentials*** (Matt Pocock) | Applied practice and idiom — annotate vs infer, `satisfies` vs `as`, deriving, the weird parts. A teaching text built on the Handbook, not a competing spec. | <https://www.totaltypescript.com>, index: [total-typescript.md](total-typescript.md) |
| **Vitest docs** | `expectTypeOf` matchers and which files `--typecheck` checks | <https://vitest.dev/api/expect-typeof> |

Where the book gives a rule of thumb and the Handbook gives a mechanism, cite both: the mechanism is
why, the rule of thumb is what to do.

## Before stating a rule as fact

- [ ] **Compiler flag** (what it does, its default) → the TSConfig Reference, plus the release notes
      for the version that changed it. Defaults moved in 6.0 (`strict`, `module`, `target`, `types`).
- [ ] **"`strict` turns that on"** → check the bundle in [../strictness.md](../strictness.md): it
      excludes `noUncheckedIndexedAccess`, `noImplicitOverride`, `exactOptionalPropertyTypes`,
      `noImplicitReturns`.
- [ ] **Language semantics** (what a type means, how narrowing behaves) → the Handbook, then the
      compiler: reproduce it in a scratch file if unsure.
- [ ] **Utility type at an edge case** → its one-line definition in `lib.es5.d.ts`
      ([../utility-types.md](../utility-types.md)). `Omit` does not key-check; `Readonly`/`Partial`
      are shallow.
- [ ] **Applied idiom** → the *Total TypeScript* chapter, paired with the Handbook mechanism behind it.
- [ ] **Version-specific claim** (`erasableSyntaxOnly` in 5.8, the 7.0 native port) → the release notes.
