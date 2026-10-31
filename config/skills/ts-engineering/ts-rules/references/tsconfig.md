# tsconfig

A `tsconfig.json` that makes the compiler as strict as the language allows and leaves nothing
load-bearing to a default. The target is **TypeScript 7.0+**, the native Go port. The base is Matt
Pocock's TSConfig Cheat Sheet (<https://www.totaltypescript.com/tsconfig-cheat-sheet>), adjusted for
7.0's defaults. Confirm any flag's exact effect and default in the TSConfig Reference
(<https://www.typescriptlang.org/tsconfig>), not from memory.

## The base — every project

Start here, not from `tsc --init`: its wall of commented-out options hides what is actually set.

```jsonc
{
  "compilerOptions": {
    "skipLibCheck": true,         // check your code, not every .d.ts in node_modules
    "target": "es2022",           // stable; prefer over the floating default
    "resolveJsonModule": true,    // permit importing .json
    "moduleDetection": "force",   // every file is a module — no accidental globals
    "isolatedModules": true,      // reject what a single-file transpiler can't handle
    "verbatimModuleSyntax": true, // force `import type`; predictable emit

    "strict": true,
    "noUncheckedIndexedAccess": true,
    "noImplicitOverride": true,
    "noImplicitReturns": true,
    "noFallthroughCasesInSwitch": true
  }
}
```

Then add the blocks below that apply. Delete nothing from the strictness lines.

Three departures from the cheat sheet:

- **No `esModuleInterop`.** It is always on and can't be set to `false`; writing `true` is a no-op.
- **No `allowJs`.** It makes `tsc` also read `.js`, widening the type-check surface and letting stray
  JavaScript compile silently. Add it only when you import `.js` source (incremental migration, JS
  checked in).
- **No `dom.iterable`.** `lib.dom` includes the iterable DOM types, and `dom.iterable` is an empty
  file.

## Strictness

### What `strict` turns on

`strict` is a bundle, and the default; write it anyway so the config says what it relies on.

| Flag | Catches |
|---|---|
| `noImplicitAny` | A parameter or variable the compiler cannot infer silently becoming `any` |
| `strictNullChecks` | `null`/`undefined` used where a value is required — the flag that makes `T` mean "a `T`", not "maybe one" |
| `strictFunctionTypes` | Unsound contravariant function-parameter assignments |
| `strictBindCallApply` | Wrongly-typed arguments to `.bind`/`.call`/`.apply` |
| `strictPropertyInitialization` | A non-optional class field never assigned in the constructor |
| `strictBuiltinIteratorReturn` | Built-in iterators' `return` value typed `any` instead of `undefined` |
| `noImplicitThis` | `this` with an implicit `any` type |
| `useUnknownInCatchVariables` | `catch (e)` where `e` is `any` — with this on it is `unknown` |

`alwaysStrict` is always on, whatever `strict` says (`false` is rejected).
`noUncheckedSideEffectImports` defaults to `true`: leave it on.

### What `strict` leaves off

**Mandatory here:**

- **`noUncheckedIndexedAccess`** — `arr[i]` and `record[key]` become `T | undefined`. The
  highest-value flag `strict` omits: without it `arr[0]` is typed `T` even when the array is empty,
  the most common crash a `strict` project still ships.
- **`noImplicitOverride`** — requires `override` when a subclass replaces a base method, so renaming
  the base method turns every stale override into a compile error instead of a silent orphan.
- **`noImplicitReturns`** — every path returns or none does.
- **`noFallthroughCasesInSwitch`** — a non-empty `case` without `break`/`return` is an error.

**Project-dependent:**

| Flag | Adds | Cost |
|---|---|---|
| `exactOptionalPropertyTypes` | `a?: string` then means absent or a `string`, rejecting an explicit `undefined`; write `a?: string \| undefined` to allow it | Stricter; some libraries' types fight it. Adopt deliberately. |
| `noUnusedLocals` / `noUnusedParameters` | Dead bindings error | Duplicates Oxlint's `no-unused-vars`, which the Gate runs, and blocks work-in-progress builds: leave off where Oxlint runs |

### Never weaken it

```jsonc
{ "strict": true, "strictNullChecks": false } // ← surrender
```

Turning off `strictNullChecks` or setting `"noImplicitAny": false` to clear a wave of errors hides the
bugs the flag found. Fix the code, or suppress the specific line with `@ts-expect-error` and a reason
([assertions.md](assertions.md#suppressions)).

## Modules and emit

### Who emits?

The most consequential choice. Set `module` explicitly: left out, it falls to a default (`esnext`)
that names no runtime. `moduleResolution` follows from it.

If `tsc` produces the JavaScript Node runs:

```jsonc
{ "module": "nodenext", "rootDir": "src", "outDir": "dist" }
```

`nodenext` matches Node's own ESM/CJS rules, driven by `package.json` `"type"` and the file
extension. Without `"type": "module"` (or `.mts` files) a `.ts` file is CommonJS, and
`verbatimModuleSyntax` rejects every `import`/`export` in it (TS1295; TS1287 for `export` on a value
declaration).

`rootDir` defaults to the tsconfig's own directory: set it when sources live in `src/`, or tsc reports
TS5011 and emits under `dist/src/` (`tsc --noEmit` still passes).

If a bundler (Vite, esbuild, Rollup, webpack) produces it and `tsc` only type-checks:

```jsonc
{ "module": "preserve", "noEmit": true }
```

`preserve` emits imports close to as-written, mirroring how the bundler sees them. `"commonjs"` only
for a legacy CommonJS-only project that cannot move to either.

**One emitter, never both.** `tsc` with an `outDir` beside a Vite/esbuild build produces two competing
outputs. Bundler emits → `tsc` gets `"noEmit": true`; `tsc` emits → the bundler consumes its output,
or `tsc` doesn't run for emit.

### `verbatimModuleSyntax` and `isolatedModules`

- **`verbatimModuleSyntax`**: `import { Thing }` always emits a runtime import, and a type-only import
  must be written `import type { Thing }` (and `export type`). The compiler never guesses which imports
  are type-only and drops them; guessing breaks side-effect imports and confuses bundlers.
- **`isolatedModules`**: every file must be transpilable in isolation, one file at a time with no
  cross-file type info, which is what esbuild, swc, and Babel do. It bans constructs that need
  whole-program knowledge, such as re-exporting a type without `export type` or referencing an ambient
  `const enum` (one declared in a `.d.ts`), so `tsc` and the fast transpiler never disagree.

### Does the runtime only strip types?

Node's built-in type stripping, esbuild in erase mode: add `"erasableSyntaxOnly": true`. It makes the
TypeScript constructs that emit runtime code compile errors, since a stripping runtime fails on them:

- `enum` (emits an object): use a `const` object and a union,
- `namespace`/`module` with runtime members,
- constructor parameter properties (`constructor(private x: number)`): assign the field explicitly.

### ES module syntax only

Named exports, never `export default`: `import fizz from './foo'` binds whatever the default export
is, under any name, so a rename upstream goes unnoticed. The exception is a tool that requires a
default export (`vite.config.ts`). No `namespace`, `import x = require()`, or `/// <reference path>`
in new code; `declare global` and `declare module` stay legal for augmenting third-party types.

## Which ambient types?

`types` defaults to `[]`: installed `@types/*` packages are not loaded unless listed, so
`process.env.HOME` fails with "Cannot find name 'process'" even with `@types/node` installed.

```jsonc
{ "types": ["node"] }            // Node globals: process, Buffer, node:* modules
```

Add test-runner globals the same way if the project uses them (`"vitest/globals"`); with explicit
`import { test } from 'vitest'` you need nothing. `["*"]` loads every `@types` package in
`node_modules`: use it only when that is what you want.

## Does it run in the DOM?

```jsonc
{ "lib": ["es2022", "dom"] }                   // browser
{ "lib": ["es2022"] }                          // Node / worker / non-DOM
```

Keep `lib` aligned with `target`.

## Is it a library?

```jsonc
{
  "declaration": true,           // emit .d.ts so consumers get types
  "isolatedDeclarations": true   // exports need annotations the .d.ts can copy, not infer
}
```

`isolatedDeclarations` turns "annotate exports" into a compile error; an export initialized with a
literal still passes.

In a monorepo library, also:

```jsonc
{
  "composite": true,             // project references + build caching
  "declarationMap": true,        // go-to-definition lands in your source, not the .d.ts
  "sourceMap": true
}
```

## Multiple configs

- **`extends`** a shared base: `{ "extends": "../tsconfig.base.json", "compilerOptions": { … } }`.
  Published bases exist (`@tsconfig/*`), but a hand-written base like the one above is small and clearer.
- A separate `tsconfig.build.json` (emit) beside `tsconfig.json` (editor and type-check) is common: the
  build one turns `noEmit` off and sets `rootDir` and `outDir`.
- The type-check config **includes the tests** ([why](tests.md#which-checker-runs-them)).

## Rejected options

7.0 fails on `baseUrl`, `moduleResolution: node10` and the other removed options, and the error names
it ("Option 'baseUrl' has been removed"). Replace `baseUrl` + `paths` with `paths` alone (resolved
relative to the tsconfig) or package `imports`; move resolution to `nodenext` or `bundler`.

## Verify

```bash
tsc --noEmit          # clean under the config
tsc --showConfig      # the final config with every `extends` merged in
```

Read `--showConfig` when a flag "isn't taking effect": it usually reveals an `extends` base overriding
you, or a flag set in the wrong file. Then prove the strictness took:

```ts
const arr: string[] = [];
arr[0].toUpperCase();   // MUST error — else noUncheckedIndexedAccess is missing
```

A config change is done when both commands pass, `--showConfig` shows every line of the base, the
probe errors, and each block above that applies holds: `module` set explicitly, one emitter, `types`
listing the ambient packages used, `lib` aligned with `target` and `dom` only in a browser,
`declaration` and `isolatedDeclarations` on a library (plus `composite` and `declarationMap` in a
monorepo), `erasableSyntaxOnly` under a stripping runtime, no rejected option.
