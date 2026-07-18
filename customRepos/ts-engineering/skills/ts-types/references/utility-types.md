# Utility Types in Practice

Total TypeScript ch 6 ("Reducing Duplication"). The full catalogue with definitions is in
`../~/gitClones/dotclaude/customRepos/ts-engineering/skills/ts-reference/references/utility-types.md`; this is when and how to use them from `ts-types`.

## The rule

When a type is a **variation of an existing type**, derive it. A hand-copied duplicate drifts the
first time one side changes; a derived one cannot.

```ts
interface Product {
  id: string;
  name: string;
  priceCents: number;
  internalCostCents: number;
}

// A variation — derive it, do not restate it:
type PublicProduct = Omit<Product, 'internalCostCents'>;
type ProductDraft  = Partial<Omit<Product, 'id'>>;
type PriceUpdate   = Pick<Product, 'id' | 'priceCents'>;
```

## The four you reach for most

| Need | Type |
|---|---|
| "Everything optional" (a patch / draft) | `Partial<T>` |
| "Only these fields" | `Pick<T, 'a' | 'b'>` |
| "Everything except these fields" | `Omit<T, 'secret'>` |
| "A map from these keys to this value" | `Record<K, V>` |

## The sharp edges — do not get cut

- **`Omit` does not check its keys.** `Omit<Product, 'nmae'>` (typo) is *not* an error and silently
  omits nothing. `Pick` *does* constrain keys to `keyof T`. Prefer `Pick` when it expresses the same
  intent; otherwise a typo'd `Omit` ships a wrong type.
- **`Partial` and `Readonly` are shallow.** `Partial<{ a: { b: number } }>` makes `a` optional but
  leaves `a.b` required. For deep versions, use a recursive mapped type
  (`../~/gitClones/dotclaude/customRepos/ts-engineering/skills/ts-generics-and-transforms/references/mapped-and-conditional.md`) or `as const` on a value.
- **`Partial` can hide required fields you needed.** A `Partial<T>` accepted as a function argument
  means every field can be missing — sometimes that is a bug, not a convenience. Reach for
  `Pick`/`Required` when only some fields are optional.

## Derive from values, not just types

You often do not need to write the base type at all — derive it from the runtime value with `typeof`
and `keyof`, so there is a single source of truth. That crosses into
`../~/gitClones/dotclaude/customRepos/ts-engineering/skills/ts-generics-and-transforms/references/deriving.md`.
