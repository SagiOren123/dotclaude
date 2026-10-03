# ts-config Anti-Patterns

## "strict is on" but `noUncheckedIndexedAccess` is missing

```jsonc
{ "compilerOptions": { "strict": true } } // ← stops one flag short
```

`strict` does not include `noUncheckedIndexedAccess`. Without it, `arr[0]` is typed `T` even when the
array is empty — the most common crash a "strict" project still ships. Add it (and
`noImplicitOverride`).

## Weakening the config to silence errors

```jsonc
{ "strict": true, "strictNullChecks": false } // ← surrender
```

Turning off `strictNullChecks` (or `noImplicitAny`) to clear a wave of errors hides the bugs the flag
found. Fix the code, or suppress the specific lines with `@ts-expect-error` and a reason. Never lower
the whole config.

## Leaving `module`/`moduleResolution` to default

Omitting `module` lets it fall out of `target`, producing resolution that changes under your feet and
`require`/`import` you didn't intend. Set it: `nodenext` for Node, `preserve` for a bundler.

## Both `tsc` and a bundler emitting

Running `tsc` with an `outDir` **and** letting Vite/esbuild build produces two competing outputs and
confusing bugs. Pick one emitter: bundler emits → `tsc` gets `"noEmit": true`; `tsc` emits → the
bundler consumes its output or you don't run `tsc` for emit.

## `enum`/`namespace`/parameter-properties under a type-stripping runtime

```ts
enum Color { Red, Green } // emits runtime code — breaks Node type-stripping / esbuild-erase
```

If the runtime only strips types, these fail (or silently misbehave). Turn on `erasableSyntaxOnly` so
the compiler flags them, and prefer a `const` object + union, or explicit field assignment.

## `skipLibCheck: false` "to be safe"

Type-checking every `.d.ts` in `node_modules` is slow and surfaces errors in *dependencies* you cannot
fix. `skipLibCheck: true` is the recommended default; it checks *your* code, not the ecosystem's.

## Committing `tsc --init`'s giant commented file

The generated `tsconfig.json` is a wall of commented-out options that hides what is actually set. Start
from the small explicit base instead — a config you can read at a glance is a config whose behavior you
know.
