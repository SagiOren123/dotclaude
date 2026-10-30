# Modules

TypeScript's module settings decide how `import`/`export` are resolved and emitted. Getting them wrong
produces "cannot find module," wrong runtime `require`/`import`, or type-only imports leaking into the
output. Reference: the TSConfig Reference module section.

## `module` and `moduleResolution` — set them, don't default

The two are usually driven by one choice of `module`:

| Runtime | `module` | Why |
|---|---|---|
| Node runs the output directly | `"nodenext"` | Matches Node's own ESM/CJS rules — driven by `package.json` `"type"` and file extension. `moduleResolution` follows automatically. |
| A bundler (Vite/esbuild/Rollup/webpack) does the real work | `"preserve"` | Emits imports close to as-written, mirroring how the bundler sees them. `tsc` only type-checks. |
| Legacy CommonJS-only project | `"commonjs"` | Only when you cannot move to the above. |

Never rely on the implicit default — it changes with `target`/`module` combinations and produces
surprising resolution. State it.

## `verbatimModuleSyntax: true`

Makes import elision explicit and predictable. With it on:

- `import { Thing }` **always** emits a runtime import.
- A type-only import **must** be written `import type { Thing }` (and `export type`).

The compiler then never guesses which imports are type-only and drops them — guessing breaks
side-effect imports and confuses bundlers. Required by some
transpilers, and it pairs with `isolatedModules`.

```ts
import { createServer } from './server';   // runtime import, emitted
import type { Config } from './config';    // erased; must say `type`
```

## `isolatedModules: true`

Guarantees every file can be transpiled **in isolation** (one file at a time, no cross-file type
info) — which is exactly what esbuild, swc, and Babel do. It bans constructs that need whole-program
knowledge, e.g. re-exporting a type without `export type`, or referencing an ambient `const enum`
(one declared in a `.d.ts`). Turn it on so `tsc` and
your fast transpiler never disagree.

## `erasableSyntaxOnly` — for type-stripping runtimes

It errors on any TypeScript construct that is **not** purely
type-level erasable — the ones that emit real runtime code:

- `enum` (emits an object)
- `namespace`/`module` with runtime members (emits code)
- constructor **parameter properties** (`constructor(private x: number)`)

Turn it on when the runtime only *strips* types and does not compile them: **Node's built-in type
stripping**, esbuild, and similar. It steers you toward plain `const` objects and unions instead of
`enum`, and explicit field assignment instead of parameter properties — which is where Total TypeScript
ch 9 lands on enums and namespaces anyway ("be wary; prefer erasable alternatives").

## ES module syntax only

Named exports, never `export default`: `import fizz from './foo'` binds whatever the default export
is, under any name, so a rename upstream goes unnoticed. The exception is a tool that requires a
default export (`vite.config.ts`). No `namespace`, `import x = require()`, or `/// <reference path>`
in new code; `declare global` and `declare module` stay legal for augmenting third-party types.
