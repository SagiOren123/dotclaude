# TypeScript

The TypeScript language and type system to a consistent standard — strict `tsconfig`, `satisfies`/`as` discipline, generics and derived types, discriminated-union modeling, and type-level testing (TypeScript Handbook, TSConfig Reference, Total TypeScript, Vitest `expectTypeOf`).

Distinct from [languages.md](languages.md), which tracks broad multi-language pattern skills; this is the dedicated TypeScript type-system package. Framework typing (React/JSX) lives in `customRepos/react-engineering/`, not here.

Source package: `customRepos/ts-engineering/` — a locally authored, self-contained package with its own `CLAUDE.md`. The always-on rules in `customRepos/ts-engineering/CLAUDE.md` are **not** installed into `~/.claude/rules/`; they apply within the package and wherever a project copies them.

| # | Skill | Why | Source | Path | Status |
|---|---|---|---|---|---|
| 1 | ts-reference | Canonical lookup surface — TypeScript Handbook, TSConfig Reference, built-in utility types, and a Total TypeScript chapter index. Cited by the other five instead of duplicating source text | ts-engineering | `customRepos/ts-engineering/skills/ts-reference/` | installed |
| 2 | ts-types | Annotate at boundaries / infer locals, `unknown` not `any` at edges, model illegal states unrepresentable with discriminated unions, narrowing, `interface` vs `type`, utility types | ts-engineering | `customRepos/ts-engineering/skills/ts-types/` | installed |
| 3 | ts-generics-and-transforms | Generic functions with the right constraints and inference; deriving types with `keyof`/`typeof`/indexed access/`ReturnType`/`Awaited`; mapped, conditional, and template-literal types | ts-engineering | `customRepos/ts-engineering/skills/ts-generics-and-transforms/` | installed |
| 4 | ts-annotations-and-assertions | `satisfies` over `as`, non-null `!` and `as` as commented escape hatches, `@ts-expect-error` over `@ts-ignore`/`@ts-nocheck`, and the weird parts (excess-property, empty-object `{}`, `as const`) | ts-engineering | `customRepos/ts-engineering/skills/ts-annotations-and-assertions/` | installed |
| 5 | ts-config | Strict `tsconfig` plus the flags `strict` omits (`noUncheckedIndexedAccess`, `noImplicitOverride`), explicit `module`/`moduleResolution` (`nodenext`/`preserve`), `verbatimModuleSyntax`/`isolatedModules`/`erasableSyntaxOnly`, and a recommended base | ts-engineering | `customRepos/ts-engineering/skills/ts-config/` | installed |
| 6 | ts-testing | Type-level assertions (`expectTypeOf`, `@ts-expect-error`, `tsd`) as part of the suite plus runtime Vitest AAA — and the `any`-trap that makes a green type suite assert nothing | ts-engineering | `customRepos/ts-engineering/skills/ts-testing/` | installed |
