# TSConfig Reference

Source of truth for each flag: the **TSConfig Reference** — <https://www.typescriptlang.org/tsconfig>.
The recommended base below is **Matt Pocock's TSConfig Cheat Sheet** —
<https://www.totaltypescript.com/tsconfig-cheat-sheet>. Confirm a flag's exact effect and default
against the reference; do not describe one from memory.

## What `strict: true` actually enables

`strict` is a bundle. As of TypeScript 7.0 it turns on:

| Flag | Catches |
|---|---|
| `noImplicitAny` | A parameter or variable the compiler cannot infer, silently becoming `any` |
| `strictNullChecks` | `null`/`undefined` used where a value is required — the flag that makes `T` mean "a `T`, not maybe one" |
| `strictFunctionTypes` | Unsound contravariant function-parameter assignments |
| `strictBindCallApply` | Wrongly-typed arguments to `.bind`/`.call`/`.apply` |
| `strictPropertyInitialization` | A non-optional class field never assigned in the constructor |
| `noImplicitThis` | `this` with an implicit `any` type |
| `useUnknownInCatchVariables` | `catch (e)` where `e` is `any` — with this on it is `unknown` |
| `alwaysStrict` | Emits `"use strict"` and parses in strict mode |

## What `strict` does NOT enable — turn these on yourself

| Flag | Why you want it |
|---|---|
| `noUncheckedIndexedAccess` | `arr[i]` and `record[key]` become `T | undefined`. Removes the single most common `strict`-passing crash — reading an index that isn't there. |
| `noImplicitOverride` | Requires the `override` keyword when a subclass replaces a base method, so a renamed base method becomes an error instead of a silent second method. |
| `exactOptionalPropertyTypes` | Distinguishes `{ a?: string }` (absent) from `{ a: string | undefined }` (present and `undefined`). Stricter; adopt deliberately. |
| `noImplicitReturns` | Every code path in a function returns, or none does. |
| `noFallthroughCasesInSwitch` | A `case` without `break`/`return` is an error. |
| `noUnusedLocals` / `noUnusedParameters` | Dead bindings are errors (prefer handling in the linter if it duplicates ESLint). |

## Matt Pocock's recommended base

**Every project** — base options:

```jsonc
{
  "compilerOptions": {
    "esModuleInterop": true,      // smooth CJS/ESM default-import interop
    "skipLibCheck": true,         // do not type-check .d.ts files — big build-time win
    "target": "es2022",           // stable; prefer over "esnext"
    "resolveJsonModule": true,    // permit importing .json
    "moduleDetection": "force",   // treat every file as a module (no accidental globals)
    "isolatedModules": true,      // reject features unsafe under single-file transpilers
    "verbatimModuleSyntax": true, // force `import type` / `export type`; predictable emit

    "strict": true,
    "noUncheckedIndexedAccess": true,
    "noImplicitOverride": true
  }
}
```

**Then pick by situation:**

| Situation | Add |
|---|---|
| Transpiling with `tsc` | `"module": "NodeNext"`, `"outDir": "dist"` |
| A library build | `"declaration": true` (emit `.d.ts`); monorepo adds `"composite": true`, `"declarationMap": true`, `"sourceMap": true` |
| Not transpiling (a bundler/linter does the emit) | `"module": "preserve"`, `"noEmit": true` |
| Runs in the DOM | `"lib": ["es2022", "dom", "dom.iterable"]` |
| Does not touch the DOM | `"lib": ["es2022"]` |
| Imports `.js` source (JS deps, incremental migration) | `"allowJs": true` — **off by default**; a TS-only project should not widen `tsc` to read `.js` |

## Module flags worth knowing exactly

- **`module: "nodenext"`** — matches Node's own ESM/CJS resolution, driven by `package.json`
  `"type"` and by file extension. The correct choice for code Node runs directly.
- **`module: "preserve"`** — emits imports roughly as written, mirroring how a bundler sees them.
  The correct choice when esbuild/Vite/Rollup does the real bundling and `tsc` only type-checks.
- **`verbatimModuleSyntax: true`** — a plain `import { X }` always emits a runtime import; a
  type-only import must be written `import type { X }`. Removes the old "elided import" guesswork and
  is required by some transpilers.
- **`erasableSyntaxOnly`** (added 5.8, present in 7.0) — errors on TypeScript constructs that are
  *not* type-only erasable: `enum`, `namespace` with runtime code, constructor parameter properties.
  Turn it on when the runtime is Node's built-in type stripping or any tool that only erases types.
- **`isolatedModules: true`** — bans constructs a single-file transpiler cannot handle correctly
  (e.g. re-exporting a type without `export type`). Keeps `tsc`, esbuild, and swc in agreement.
