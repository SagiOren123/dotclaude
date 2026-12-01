# Config and modules

## The base

```jsonc
{
  "compilerOptions": {
    "skipLibCheck": true,
    "target": "es2022",
    "resolveJsonModule": true,
    "moduleDetection": "force",   // every file is a module
    "verbatimModuleSyntax": true, // force `import type`; predictable emit; implies isolatedModules

    "strict": true,
    "noUncheckedIndexedAccess": true,
    "noImplicitOverride": true,
    "noImplicitReturns": true,
    "noFallthroughCasesInSwitch": true
  }
}
```

Then add the blocks below that apply, deleting nothing from the strictness lines. No `esModuleInterop` (always on in 7.0), no `allowJs` unless importing `.js` source, no `dom.iterable` (empty; `dom` includes it).

- **`strict`** is the default and a bundle (`noImplicitAny`, `strictNullChecks`, `strictFunctionTypes`, `strictBindCallApply`, `strictPropertyInitialization`, `strictBuiltinIteratorReturn`, `noImplicitThis`, `useUnknownInCatchVariables`); write it anyway. `alwaysStrict` can't be turned off; leave `noUncheckedSideEffectImports` at its `true` default.
- **What `strict` leaves off, mandatory here:** `noUncheckedIndexedAccess` (without it `arr[0]` is `T` on an empty array), `noImplicitOverride`, `noImplicitReturns`, `noFallthroughCasesInSwitch`.
- **Project-dependent:** `exactOptionalPropertyTypes` (some libraries' types fight it; adopt deliberately). Leave `noUnusedLocals`/`noUnusedParameters` off where Oxlint runs: they duplicate `no-unused-vars` and block work-in-progress builds.
- **Who emits?** Set `module` explicitly; left out, it falls to `esnext`, which names no runtime. `tsc` emits for Node: `{ "module": "nodenext", "rootDir": "src", "outDir": "dist" }`. Without `"type": "module"` a `.ts` file is CommonJS and `verbatimModuleSyntax` rejects its `import`s (TS1295), and a missing `rootDir` gives TS5011 and `dist/src/`. A bundler emits: `{ "module": "preserve", "noEmit": true }`. One emitter, never both.
- **Stripping runtime** (Node type stripping, esbuild erase): `"erasableSyntaxOnly": true`, which rejects `enum`, runtime `namespace`, and constructor parameter properties.
- **`types`:** list `["node"]` up front, and add `"vitest/globals"` only if tests use globals. `["*"]` loads every `@types` package.
- **`lib`:** `["es2022", "dom"]` in a browser, `["es2022"]` elsewhere, aligned with `target`.
- **Library:** `declaration` and `isolatedDeclarations` (exports need annotations the `.d.ts` can copy); in a monorepo also `composite`, `declarationMap`.
- **Multiple configs:** `extends` a shared base; a `tsconfig.build.json` for emit beside `tsconfig.json` for type-checking. The type-check config includes the tests.
- **Rejected in 7.0:** `baseUrl`, `moduleResolution: node10` and the other removed options, each named in the error. Replace `baseUrl` + `paths` with `paths` alone or package `imports`.

## ES module syntax only

`import fizz from './foo'` binds whatever the default export is, under any name, so a rename upstream goes unnoticed. `export default` only where a tool requires it (`vite.config.ts`). No `namespace`, `import x = require()` or `/// <reference path>` in new code; `declare global` and `declare module` stay legal for augmenting third-party types.

## Verify

```bash
tsc --noEmit       # clean under the config
tsc --showConfig   # every `extends` merged in: shows why a flag "isn't taking effect"
```

```ts
const arr: string[] = [];
arr[0].toUpperCase(); // MUST error — else noUncheckedIndexedAccess is missing
```

Done when both commands pass, `--showConfig` shows every line of the base, the probe errors, and each block above that applies holds.
