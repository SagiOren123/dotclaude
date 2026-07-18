---
name: ts-reference
description: Canonical reference for TypeScript language and configuration — the TypeScript Handbook, the TSConfig reference, the built-in utility types, and a chapter index into Total TypeScript (Matt Pocock). This is a lookup surface cited by the other TypeScript skills rather than a workflow. Use when you need the exact, authoritative wording of a TypeScript rule: what a compiler flag does, the signature of a built-in utility type, how a Handbook feature behaves, or which chapter covers a concept.
---

# TypeScript Standards Reference

The rules are in `~/gitClones/dotclaude/customRepos/ts-engineering/CLAUDE.md`. This is the shared foundation for `ts-types`,
`ts-generics-and-transforms`, `ts-annotations-and-assertions`, `ts-config`, and `ts-testing`. Those
skills duplicate the short checklist they need; this is where the full text and the source citations
live.

## Reference files

| File | Covers |
|---|---|
| [`references/handbook.md`](references/handbook.md) | TypeScript Handbook — everyday types, narrowing, generics, the type manipulation features, and where each lives |
| [`references/tsconfig.md`](references/tsconfig.md) | The `tsconfig.json` compiler options that matter, verbatim intent, plus Matt Pocock's recommended base |
| [`references/utility-types.md`](references/utility-types.md) | Every built-in utility type (`Partial`, `Pick`, `Record`, `ReturnType`, …) with its definition |
| [`references/total-typescript.md`](references/total-typescript.md) | *Total TypeScript: The Essentials* — chapter → concept index, so a claim can be traced to a source |

## The sources, and what each is authoritative for

They overlap but do not conflict, because each owns a different question.

**The TypeScript Handbook** (typescriptlang.org/docs/handbook) is authoritative for *language
semantics* — what a type means, how narrowing works, what a generic infers. When behavior is in
question, the Handbook and the compiler win.

**The TSConfig Reference** (typescriptlang.org/tsconfig) is authoritative for *what each compiler
flag does*. It is the only place to confirm a flag's exact effect and its default; do not describe a
flag from memory.

**Total TypeScript: The Essentials** (Matt Pocock, No Starch Press) is authoritative for *applied
practice and idiom* — annotate-vs-infer, `satisfies` vs `as`, deriving types, the "weird parts". It
is a teaching text built on the Handbook, not a competing spec. Where it gives a rule of thumb and
the Handbook gives a mechanism, cite both: the mechanism is why, the rule of thumb is what to do.

## Two things people state wrong from memory

**`strict: true` does not turn on everything.** It is a bundle (`noImplicitAny`,
`strictNullChecks`, `strictFunctionTypes`, `strictBindCallApply`, `strictPropertyInitialization`,
`noImplicitThis`, `useUnknownInCatchVariables`, `alwaysStrict`). It **excludes**
`noUncheckedIndexedAccess`, `noImplicitOverride`, `exactOptionalPropertyTypes`, and
`noImplicitReturns` — each must be enabled separately. See [`references/tsconfig.md`](references/tsconfig.md).

**A utility type is just a type, defined in `lib.es5.d.ts`.** `Partial<T>`, `Pick<T, K>`,
`ReturnType<T>` are not compiler magic — they are mapped/conditional types you could write yourself,
and reading their one-line definition tells you exactly what they do at an edge case. See
[`references/utility-types.md`](references/utility-types.md).
