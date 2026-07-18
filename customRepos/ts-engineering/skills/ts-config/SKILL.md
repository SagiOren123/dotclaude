---
name: ts-config
description: Write a tsconfig.json to a consistent standard — strict on plus the flags strict does not imply (noUncheckedIndexedAccess, noImplicitOverride), module and moduleResolution set explicitly (nodenext for Node, preserve for a bundler), verbatimModuleSyntax and isolatedModules for predictable emit, and the recommended base from Matt Pocock's cheat sheet. Use when asked to create or fix a tsconfig, turn on strict mode, choose module/moduleResolution, set up a new TypeScript project, configure tsc as a type-checker vs a bundler, or decide between erasable syntax and enums/namespaces.
---

# TypeScript Config

Produces a `tsconfig.json` that makes the compiler as strict as the language allows and leaves nothing
load-bearing to a default: strictness on, modules set explicitly, emit predictable.

The rules are in `~/gitClones/dotclaude/customRepos/ts-engineering/CLAUDE.md`. The authoritative flag reference is
`~/gitClones/dotclaude/customRepos/ts-engineering/skills/ts-reference/references/tsconfig.md` (sourced from the TSConfig Reference and Pocock's cheat
sheet). This skill is how to assemble one.

## Start here

1. **Begin from the recommended base**, not an empty file or `tsc --init`'s commented dump. Copy the
   base block below and delete nothing from the strictness section. `references/strictness.md`.
2. **Turn on the flags `strict` forgets** — `noUncheckedIndexedAccess`, `noImplicitOverride`. `strict`
   is a bundle that excludes them. `references/strictness.md`.
3. **Set `module`/`moduleResolution` for your runtime, explicitly** — `nodenext` if Node runs the
   output, `preserve` if a bundler does. Never leave it implicit. `references/modules.md`.
4. **Decide who emits.** `tsc` transpiles (`"module": "NodeNext"`, `outDir`), or a bundler does and
   `tsc` only type-checks (`"module": "preserve"`, `"noEmit": true`). `references/project-setup.md`.
5. **Match the runtime's syntax limits** — turn on `erasableSyntaxOnly` if the runtime only strips
   types (Node type-stripping, esbuild), which bans `enum`/`namespace`/parameter-properties.
   `references/modules.md`.
6. **Check `anti-patterns.md`**, then run `checklist.md`.

## The recommended base

```jsonc
{
  "compilerOptions": {
    // Base — every project
    "esModuleInterop": true,
    "skipLibCheck": true,
    "target": "es2022",
    "resolveJsonModule": true,
    "moduleDetection": "force",
    "isolatedModules": true,
    "verbatimModuleSyntax": true,

    // Strictness — every project
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "noImplicitOverride": true

    // + module / lib / emit block chosen per situation — see references/project-setup.md
  }
}
```

Situational additions (`module`, `lib`, `outDir`/`noEmit`, `declaration`) in
`references/project-setup.md`.

> **`allowJs` is opt-in, not base.** Pocock's cheat sheet lists `"allowJs": true`, but a TypeScript-only
> project should leave it off — turning it on makes `tsc` also read `.js`, widening the type-check
> surface and letting stray JavaScript compile silently. Add `"allowJs": true` only when you actually
> import `.js` files (incremental migration, JS deps checked in source). Default off.

## References

| File | Covers |
|---|---|
| `references/strictness.md` | What `strict` includes, what it excludes, and each extra flag worth turning on |
| `references/modules.md` | `module`/`moduleResolution`, `nodenext` vs `preserve`, `verbatimModuleSyntax`, `isolatedModules`, `erasableSyntaxOnly` |
| `references/project-setup.md` | The four situational blocks (tsc-transpile, bundler, DOM, library) and `tsc` as type-checker |

## Verify

```bash
tsc --noEmit                # type-check clean under the config
tsc --showConfig            # print the fully-resolved config, incl. inherited/extended values
```

Sanity checks after writing it:

```ts
const arr: string[] = [];
arr[0].toUpperCase();       // MUST error → noUncheckedIndexedAccess is on
const x: any = 1;           // deliberate `any` still allowed; accidental one (noImplicitAny) is not
```

If `arr[0].toUpperCase()` does *not* error, `noUncheckedIndexedAccess` is missing — the most common
gap in a config that "has strict on."
