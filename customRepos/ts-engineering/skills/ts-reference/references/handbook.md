# TypeScript Handbook — Map

Where each language feature is defined, so a claim can be traced. Source: the **TypeScript
Handbook** — <https://www.typescriptlang.org/docs/handbook/intro.html>. The Handbook and the
compiler are authoritative for semantics.

## Everyday types

<https://www.typescriptlang.org/docs/handbook/2/everyday-types.html>

- Primitives (`string`, `number`, `boolean`), arrays (`T[]` / `Array<T>`), `any` and why to avoid it.
- Type annotations on variables and functions; **contextual typing** (inference from position).
- Object types, optional properties (`?`), union types.
- Type aliases (`type`) vs interfaces (`interface`); type assertions (`as`); literal types;
  `null`/`undefined` under `strictNullChecks`; the non-null `!`.

## Narrowing

<https://www.typescriptlang.org/docs/handbook/2/narrowing.html>

- `typeof` guards, truthiness narrowing, equality narrowing, the `in` operator, `instanceof`.
- Assignment narrowing, control-flow analysis, **type predicates** (`x is Fish`), **assertion
  functions**, discriminated unions, and the `never` exhaustiveness check.

## Functions

<https://www.typescriptlang.org/docs/handbook/2/functions.html>

- Function type expressions, call/construct signatures, generic functions and constraints,
  optional/default/rest parameters, `this` parameters, overloads, `void` vs `undefined`, `unknown`.

## Objects

<https://www.typescriptlang.org/docs/handbook/2/objects.html>

- Property modifiers (`?`, `readonly`), index signatures, `extends` on interfaces, intersection
  types, generic object types, `ReadonlyArray`, tuple types, and **excess property checks**.

## Type manipulation (the "advanced" half)

<https://www.typescriptlang.org/docs/handbook/2/types-from-types.html>

| Feature | Page |
|---|---|
| Generics | `.../2/generics.html` |
| `keyof` | `.../2/keyof-types.html` |
| `typeof` | `.../2/typeof-types.html` |
| Indexed access `T[K]` | `.../2/indexed-access-types.html` |
| Conditional types + `infer` | `.../2/conditional-types.html` |
| Mapped types | `.../2/mapped-types.html` |
| Template literal types | `.../2/template-literal-types.html` |

## Classes and modules

- Classes — `.../2/classes.html`: fields, `readonly`, parameter properties, `implements`, `override`,
  member visibility, abstract classes.
- Modules — `.../2/modules.html`: ES module syntax, `import type`/`export type`, module resolution.

## Declaration files and release notes

- Declaration files (`.d.ts`) — `.../declaration-files/introduction.html`.
- **Release notes** — <https://www.typescriptlang.org/docs/handbook/release-notes/overview.html> —
  the authority for which version introduced a feature or flag.
