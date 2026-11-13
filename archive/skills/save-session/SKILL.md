---
name: save-session
description: Write a session summary and conversation log to the Obsidian vault. Use for save session, log session, or end of sessions with code, decisions, or config changes.
---

Write a session entry to the Obsidian vault at `~/gitClones/codex/Claude/Sessions/YYYY-MM-DD.md`.

Vault layout conventions: `~/gitClones/dotclaude/archive/skills/obsidian-vault/VAULT.md` (archived skill, not installed).

## Steps

1. Run `date +%Y-%m-%d` and `date +%H:%M` via Bash; take the time only from their output.
2. Check if the target file exists with `ls`.
   - Does **not** exist → create with `# Sessions — YYYY-MM-DD` heading, then the entry block.
   - Already exists → append `---` separator then the entry block. Never overwrite.

## Entry Format

```
## HH:MM — <one-line session title>  (~Xm)

**Working dir:** `<absolute path>`

### Summary

**What changed:**
- <concrete outcome 1>
- <concrete outcome 2>

**Key decisions:**
- <non-obvious choice, tradeoff, or constraint> (omit section if none)

**Files touched:**
- `<path>` (omit section if none)

### Log

**User:** <exact message>

**Claude:** <exact response>

**User:** <exact message>

**Claude:** <exact response>

... (continue for every turn in the session)
```

## Field rules

- **(~Xm)**: duration estimated from conversation length
- **Session title**: 5–8 words, what was accomplished (not attempted)
- **What changed**: concrete outcomes only — files created/edited, features added, bugs fixed, configs changed
- **Key decisions**: non-obvious choices, tradeoffs, things future-you needs to know
- **Files touched**: absolute or `~/`-relative paths
- **Log**: every user and Claude turn, verbatim and in order.

## When to skip

Skip if the session was pure Q&A with no code changes, decisions, or config changes, and the user has not explicitly invoked `/save-session`.
