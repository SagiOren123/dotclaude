# Sources

Which source is authoritative for which question, and the check to run before stating a TypeScript
rule as fact.

| Source | Authoritative for | Where |
|---|---|---|
| **TypeScript Handbook** | Language semantics — what a type means, how narrowing works, what a generic infers. | <https://www.typescriptlang.org/docs/handbook/intro.html> |
| **TSConfig Reference** | What each compiler flag does, and its default. | <https://www.typescriptlang.org/tsconfig> |
| **Release notes** | Which version introduced, changed, deprecated, or removed a feature or flag (6.0 changed many defaults; 7.0 removed what 6.0 deprecated). | <https://www.typescriptlang.org/docs/handbook/release-notes/overview.html> |
| ***Total TypeScript: The Essentials*** (Matt Pocock, with Taylor Bell) | Applied practice and idiom — annotate vs infer, `satisfies` vs `as`, deriving, the weird parts. A teaching text built on the Handbook, not a competing spec. | <https://www.totaltypescript.com> |
| **Vitest docs** | `expectTypeOf` matchers and which files `--typecheck` checks | <https://vitest.dev/api/expect-typeof> |

## Before stating a rule as fact

- [ ] **Compiler flag** (what it does, its default) → the TSConfig Reference, plus the release notes
      for the version that changed it. Defaults moved in 6.0 (`strict`, `module`, `target`, `types`).
- [ ] **"`strict` turns that on"** → the bundle in [tsconfig.md](tsconfig.md#what-strict-turns-on).
- [ ] **Language semantics** (what a type means, how narrowing behaves) → the Handbook, then the
      compiler: reproduce it in a scratch file if unsure.
- [ ] **Utility type at an edge case** → its one-line definition in `lib.es5.d.ts`
      ([generics.md](generics.md#utility-types)).
- [ ] **Applied idiom** → the *Total TypeScript* chapter, paired with the Handbook mechanism behind it.
- [ ] **Version-specific claim** (`erasableSyntaxOnly` in 5.8, the 7.0 native port) → the release notes.

## Handbook pages

Under <https://www.typescriptlang.org/docs/handbook/2/>:

| Page | Defines |
|---|---|
| `everyday-types.html` | Primitives, arrays, `any`, annotations, contextual typing, object types, optional properties, unions, `type` vs `interface`, `as`, literal types, `null`/`undefined` under `strictNullChecks`, `!` |
| `narrowing.html` | `typeof`, truthiness, equality, `in`, `instanceof`, assignment narrowing, control flow, type predicates, assertion functions, discriminated unions, `never` exhaustiveness |
| `functions.html` | Function type expressions, call/construct signatures, generic functions and constraints, optional/default/rest parameters, `this` parameters, overloads, `void` vs `undefined`, `unknown` |
| `objects.html` | `?` and `readonly`, index signatures, `extends`, intersections, generic object types, `ReadonlyArray`, tuples, excess property checks |
| `types-from-types.html` | Index of the type-manipulation pages: `generics.html`, `keyof-types.html`, `typeof-types.html`, `indexed-access-types.html`, `conditional-types.html`, `mapped-types.html`, `template-literal-types.html` |
| `classes.html` | Fields, `readonly`, parameter properties, `implements`, `override`, visibility, abstract classes |
| `modules.html` | ES module syntax, `import type`/`export type`, module resolution |

Declaration files: <https://www.typescriptlang.org/docs/handbook/declaration-files/introduction.html>.

## *Total TypeScript* chapters

Each chapter, mapped to the reference that carries its rules.

| Chapter | Covers | Here |
|---|---|---|
| 4 Essential Types and Annotations | annotations vs inference, `any`, optional properties, typing functions, `void` | [types.md](types.md) |
| 5 Unions, Literals, and Narrowing | unions and literals, narrowing, discriminated unions, `unknown` vs `any`, `never` | [types.md](types.md) |
| 6 Objects | intersections, `interface extends`, index signatures, `Record`, `Partial`/`Required`/`Pick`/`Omit` | [types.md](types.md), [generics.md](generics.md) |
| 7 Mutability | `let` vs `const` inference, `readonly`, `as const` | [assertions.md](assertions.md) |
| 8 Classes | constructors, initializers, visibility, `override`, abstract classes | — |
| 9 TypeScript-only Features | parameter properties, enums, namespaces, erasable syntax | [tsconfig.md](tsconfig.md#does-the-runtime-only-strip-types) |
| 10 Deriving Types | `keyof`, `typeof`, indexed access, `ReturnType`/`Parameters`/`Awaited`, deriving vs decoupling | [generics.md](generics.md) |
| 11 Annotations and Assertions | `satisfies`, `as`, `!`, `@ts-expect-error`/`@ts-ignore`/`@ts-nocheck` | [assertions.md](assertions.md) |
| 12 The Weird Parts | evolving `any`, excess property checks, open vs closed objects, `{}`, type vs value, `this` | [types.md](types.md#the-weird-parts) |
