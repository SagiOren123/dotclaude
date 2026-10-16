# Total TypeScript: The Essentials — Chapter Index

*Total TypeScript: The Essentials*, Matt Pocock with Taylor Bell (No Starch Press). The applied-idiom
authority for this package. This index maps a concept to its chapter so a rule of thumb can be traced
to its source; it is not a substitute for the book. Companion material and exercises:
<https://www.totaltypescript.com>.

## Part I — Getting Started

- **Ch 1 Kickstart Your TypeScript Setup** — what TS is, transpiling, installing, the dev pipeline.
- **Ch 2 IDE Superpowers** — autocomplete, error introspection, hovering, go-to-definition, JSDoc.
- **Ch 3 TypeScript in the Development Pipeline** — `tsc`, watch mode, TS as a linter, frameworks.

## Part II — Fundamentals

- **Ch 4 Essential Types and Annotations** — annotations vs inference, `any`, object literal types,
  optional properties, type aliases, typing functions (optional/default/rest params, return types,
  `void`). → [`annotations-and-inference.md`](../annotations-and-inference.md).
- **Ch 5 Unions, Literals, and Narrowing** — union & literal types, wide vs narrow, narrowing with
  `if`/`throw`/`in`/`instanceof`, discriminated unions, `unknown` vs `any`, `never`. →
  [`unions-and-narrowing.md`](../unions-and-narrowing.md).

## Part III — Objects, Classes, and Mutability

- **Ch 6 Objects** — intersections, `interface extends`, index signatures, `Record`, reducing
  duplication with `Partial`/`Required`/`Pick`/`Omit`. → [`objects-and-interfaces.md`](../objects-and-interfaces.md), [`utility-types.md`](../utility-types.md).
- **Ch 7 Mutability** — inference of `let` vs `const`, `readonly` properties and arrays, `as const`
  for deep immutability and literal inference. → [`satisfies-vs-as.md`](../satisfies-vs-as.md).
- **Ch 8 Classes** — constructors, property initializers, `readonly`/optional/visibility, inheritance,
  `override`, abstract classes.
- **Ch 9 TypeScript-only Features** — parameter properties, enums (and why to be wary), namespaces,
  erasable syntax and the future of TS-as-syntax. → [`modules.md`](../modules.md) for `erasableSyntaxOnly`.

## Part IV — Working with the Compiler

- **Ch 10 Deriving Types** — `keyof`, `typeof`, indexed access, `ReturnType`/`Parameters`/`Awaited`,
  `Exclude`/`Extract`, deriving vs decoupling. → [`deriving.md`](../deriving.md).
- **Ch 11 Annotations and Assertions** — annotating values with `satisfies`, `as`, non-null `!`,
  `@ts-expect-error`/`@ts-ignore`/`@ts-nocheck`, when to suppress. →
  [`satisfies-vs-as.md`](../satisfies-vs-as.md), [`error-suppression.md`](../error-suppression.md).
- **Ch 12 The Weird Parts** — evolving `any`, excess property checks, open vs closed / fresh vs stale
  objects, empty object type, type-vs-value worlds, `this` in functions, function assignability. →
  [`the-weird-parts.md`](../the-weird-parts.md).

## Introduction — testing conventions

The book verifies its exercises with **`@ts-expect-error`** and **Vitest**. → [`type-tests.md`](../type-tests.md), [`runtime-tests.md`](../runtime-tests.md).
