---
paths:
  - "**/*.ts"
  - "**/*.tsx"
  - "**/*.js"
  - "**/*.jsx"
---
# Biome Hooks (overrides ecc/typescript/hooks.md and ecc/web/hooks.md)

> **This rule OVERRIDES and REPLACES** the Prettier and ESLint hook recommendations in
> `ecc/typescript/hooks.md` and `ecc/web/hooks.md`. Use Biome for all JS/TS/JSX/TSX
> formatting and linting — do NOT wire separate Prettier or ESLint hooks.

Biome is the single tool for formatting and linting JS/TS/JSX/TSX. It replaces both
Prettier and ESLint. Projects should have `@biomejs/biome` in devDependencies and a
`biome.json` config at the repo root.

## PostToolUse: Format + Lint on Save

```json
{
  "hooks": {
    "PostToolUse": [
      {
        "matcher": "Write|Edit",
        "command": "npx biome check --write \"$FILE_PATH\"",
        "description": "Format and lint with Biome after every JS/TS edit"
      }
    ]
  }
}
```

`biome check --write` runs both the formatter and the linter (with safe auto-fixes) in one pass.

## PostToolUse: Type Check

TypeScript type checking is not handled by Biome — keep the `tsc` hook separately:

```json
{
  "hooks": {
    "PostToolUse": [
      {
        "matcher": "Write|Edit",
        "command": "npx tsc --noEmit --pretty false",
        "description": "Type-check after TS/TSX edits"
      }
    ]
  }
}
```

## Project Setup Checklist

When setting up a new JS/TS/React project:

- [ ] `npm install --save-dev @biomejs/biome` (or pnpm/yarn equivalent)
- [ ] `npx biome init` — generates `biome.json`
- [ ] Remove `eslint`, `prettier`, and all their plugins/configs from `package.json`
- [ ] Delete `eslint.config.*`, `.eslintrc.*`, `.prettierrc.*`, `prettier.config.*`
- [ ] Update scripts: `"lint": "biome check ."`, `"format": "biome format --write ."`
- [ ] Add `"check": "biome check --write ."` as the combined lint+format script
