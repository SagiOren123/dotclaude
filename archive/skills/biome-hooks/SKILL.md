---
name: biome-hooks
description: Set up Biome as the sole JS/TS format+lint tool and PostToolUse hooks. Use for new JS/TS/React projects, Prettier+ESLint migration, or format-on-save hooks.
---

Biome is the single tool for formatting and linting JS/TS/JSX/TSX.

## Project setup

When setting up a new JS/TS project with Biome:

1. Install: `npm install --save-dev @biomejs/biome` (or pnpm/yarn equivalent)
2. Init: `npx biome init` — generates `biome.json` at repo root
3. Remove `eslint`, `prettier`, and all their plugins/configs from `package.json`
4. Delete `eslint.config.*`, `.eslintrc.*`, `.prettierrc.*`, `prettier.config.*`
5. Update scripts:
   ```json
   "lint": "biome check .",
   "format": "biome format --write .",
   "check": "biome check --write ."
   ```

## PostToolUse hooks

Wire these two hooks in `.claude/settings.json`:

```json
{
  "hooks": {
    "PostToolUse": [
      {
        "matcher": "Write|Edit",
        "command": "npx biome check --write \"$FILE_PATH\"",
        "description": "Format and lint with Biome after every JS/TS edit"
      },
      {
        "matcher": "Write|Edit",
        "command": "npx tsc --noEmit --pretty false",
        "description": "Type-check after TS/TSX edits"
      }
    ]
  }
}
```

`biome check --write` runs formatter + linter (safe auto-fixes) in one pass. TypeScript type checking is not handled by Biome — keep the `tsc` hook separately.
