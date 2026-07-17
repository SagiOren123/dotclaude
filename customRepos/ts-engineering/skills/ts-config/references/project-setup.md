# Project Setup

The base config (`SKILL.md`) is the same everywhere. What changes is the **module / lib / emit**
block, chosen by four questions. Source: Matt Pocock's TSConfig Cheat Sheet.

## The four situational blocks

Start from the base, then add exactly the blocks that apply.

### 1. Are you transpiling with `tsc`?

If `tsc` produces the JavaScript you run:

```jsonc
{
  "module": "NodeNext",
  "outDir": "dist"
}
```

If **a bundler** produces it and `tsc` only type-checks:

```jsonc
{
  "module": "preserve",
  "noEmit": true
}
```

This is the most consequential choice — see `references/modules.md`.

### 2. Is it a library (do others import your build)?

Add declaration output so consumers get types:

```jsonc
{
  "declaration": true          // emit .d.ts
}
```

In a monorepo library, also:

```jsonc
{
  "composite": true,           // project references + build caching
  "declarationMap": true,      // go-to-definition jumps to your source, not the .d.ts
  "sourceMap": true
}
```

### 3. Does it run in the DOM?

```jsonc
{ "lib": ["es2022", "dom", "dom.iterable"] }   // browser
{ "lib": ["es2022"] }                          // Node / worker / non-DOM
```

Keep `lib` aligned with `target: "es2022"`.

## `tsc` as a type-checker, not a build tool

In most modern setups a bundler emits the JavaScript and `tsc` is run **only** to type-check:

```jsonc
{ "module": "preserve", "noEmit": true }
```

```bash
tsc --noEmit          # the type-check step in CI and in your editor
```

The bundler is faster and handles the emit; `tsc` remains the source of truth for *types*. Do not have
both emit — pick one emitter. This is why `noEmit: true` pairs with `module: "preserve"`.

## Multiple configs

- **`extends`** a shared base: `{ "extends": "../tsconfig.base.json", "compilerOptions": { … } }`.
  Published bases exist (`@tsconfig/*`, the `tsconfig/bases` repo) if you don't want to maintain your
  own — but a hand-written base from the cheat sheet is small and clearer.
- A separate `tsconfig.build.json` (emit) vs `tsconfig.json` (editor/type-check) is common: the build
  one turns `noEmit` off and sets `outDir`.

## Verify a resolved config

```bash
tsc --showConfig      # prints the final config with all `extends` merged in
```

Read this when a flag "isn't taking effect" — it usually reveals an `extends` base overriding you, or a
flag set in the wrong file.

## Source layout (navigation)

`tsconfig` does not decide folder shape, but a green type-check with an unreadable tree still fails
review.

- **Anti-pattern:** extract `errors.ts` (25 lines) and leave `schema.ts` / `compose.ts` at 400+.
  The leftover is the thing that needed cutting — length is how you notice it, family is how you cut
  it. Defer to the project's coding-style rule for an actual line limit. Split by **constructor
  family**:
  - `schema.ts` — `Schema`, `Infer`, `Brand`, `InferShape` only
  - `primitives.ts` — string / number / boolean / literal / array
  - `object.ts` — object + unknown-key policy
  - `combinators.ts` — union / discriminatedUnion / lazy / refine / transform
  - `errors.ts` / `result.ts` — validation errors + Result helpers
- **`index.ts` exports the public API only**; implementation details stay unexported or
  `export type`-only where needed.
- Done check: no god-file left beside the tiny extracted helpers; stranger finds `ValidationError`,
  `Result`, and `string()`/`object()` in ≤3 files; README shows `Infer<typeof schema>` once.
