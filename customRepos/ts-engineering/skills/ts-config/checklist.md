# ts-config Checklist

- [ ] **`strict: true`** present and never partially disabled.
- [ ] **`noUncheckedIndexedAccess: true`** and **`noImplicitOverride: true`** added (strict omits them).
- [ ] **`module`/`moduleResolution` set explicitly** — `nodenext` (Node) or `preserve` (bundler).
- [ ] **One emitter** — either `tsc` (`outDir`) or a bundler (`"noEmit": true`), not both.
- [ ] **`verbatimModuleSyntax: true`** and **`isolatedModules: true`** on.
- [ ] **`skipLibCheck: true`**, **`target`/`lib` aligned** (`es2022`, +`dom` only in the browser).
- [ ] **`erasableSyntaxOnly`** on when the runtime only strips types (Node type-stripping, esbuild).
- [ ] **Library?** `declaration: true` (+`composite`/`declarationMap` in a monorepo).
- [ ] Config is the small explicit base, not `tsc --init`'s commented dump.
- [ ] **Source stays navigable** — every `src` file ≤250 lines; split by family (primitives / object / combinators), not a 500-line leftover beside tiny helpers; `index.ts` exports the public DSL only.
- [ ] `tsc --noEmit` clean; `arr[0].method()` errors (proves `noUncheckedIndexedAccess`); `tsc
      --showConfig` shows what you expect.
