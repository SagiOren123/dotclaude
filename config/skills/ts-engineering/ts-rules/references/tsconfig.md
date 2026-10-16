# tsconfig

A `tsconfig.json` that makes the compiler as strict as the language allows and leaves nothing
load-bearing to a default. The base is Matt Pocock's TSConfig Cheat Sheet
(<https://www.totaltypescript.com/tsconfig-cheat-sheet>), adjusted for TypeScript 6.0's new defaults.
Confirm any flag's exact effect in the TSConfig Reference (<https://www.typescriptlang.org/tsconfig>).

## The base — every project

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
    "noImplicitOverride": true
  }
}
```

Then add the blocks below that apply. Delete nothing from the strictness lines
([strictness.md](strictness.md)).

Three departures from the cheat sheet, which predates 6.0:

- **No `esModuleInterop`.** Since 6.0 it is always on and can't be set to `false`; writing `true` is a
  no-op.
- **No `allowJs`.** It makes `tsc` also read `.js`, widening the type-check surface and letting stray
  JavaScript compile silently. Add it only when you import `.js` source (incremental migration, JS
  checked in).
- **No `dom.iterable`.** Since 6.0 `lib.dom` includes the iterable DOM types, and `dom.iterable` is an
  empty file.

## Situational blocks

### Who emits?

The most consequential choice ([modules.md](modules.md)). If `tsc` produces the JavaScript you run:

```jsonc
{ "module": "nodenext", "outDir": "dist" }
```

`nodenext` follows `package.json` `"type"`: without `"type": "module"` (or `.mts` files) a `.ts` file
is CommonJS, and `verbatimModuleSyntax` rejects every `import`/`export` in it (TS1295; TS1287 for `export` on a value declaration).

If a bundler produces it and `tsc` only type-checks:

```jsonc
{ "module": "preserve", "noEmit": true }
```

One emitter, never both. In most modern setups the bundler emits and `tsc --noEmit` is the type-check
step in CI and the editor — the source of truth for *types*.

### Which ambient types?

Since 6.0 `types` defaults to `[]`: installed `@types/*` packages are not loaded unless listed.

```jsonc
{ "types": ["node"] }            // Node globals: process, Buffer, node:* modules
```

Add test-runner globals the same way if the project uses them (`"vitest/globals"`); with explicit
`import { test } from 'vitest'` you need nothing.

### Does it run in the DOM?

```jsonc
{ "lib": ["es2022", "dom"] }                   // browser
{ "lib": ["es2022"] }                          // Node / worker / non-DOM
```

Keep `lib` aligned with `target`.

### Is it a library?

```jsonc
{ "declaration": true }          // emit .d.ts so consumers get types
```

In a monorepo library, also:

```jsonc
{
  "composite": true,             // project references + build caching
  "declarationMap": true,        // go-to-definition lands in your source, not the .d.ts
  "sourceMap": true
}
```

### Does the runtime only strip types?

Node's built-in type stripping, esbuild in erase mode: add `"erasableSyntaxOnly": true` so `enum`,
runtime `namespace`, and parameter properties are compile errors ([modules.md](modules.md)).

## Multiple configs

- **`extends`** a shared base: `{ "extends": "../tsconfig.base.json", "compilerOptions": { … } }`.
  Published bases exist (`@tsconfig/*`), but a hand-written base like the one above is small and clearer.
- A separate `tsconfig.build.json` (emit) beside `tsconfig.json` (editor and type-check) is common: the
  build one turns `noEmit` off and sets `outDir`.
- The type-check config **includes the tests**. `expectTypeOf` and `@ts-expect-error` in a test file
  are verified only when `tsc` reads it.

## Verify

```bash
tsc --noEmit          # clean under the config
tsc --showConfig      # the final config with every `extends` merged in
```

Read `--showConfig` when a flag "isn't taking effect" — it usually reveals an `extends` base overriding
you, or a flag set in the wrong file. Then prove the strictness took:

```ts
const arr: string[] = [];
arr[0].toUpperCase();   // MUST error — else noUncheckedIndexedAccess is missing
```
