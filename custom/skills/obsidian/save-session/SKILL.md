---
name: save-session
description: Write a session summary + full conversation log to the Obsidian vault. Use when the user says "save session", "log session", or at the end of any session where code was changed, decisions were made, or configuration was modified.
---

Write a session entry to the Obsidian vault at `~/gitClones/codex/Claude/Sessions/YYYY-MM-DD.md`.

See [../obsidian-vault/VAULT.md](../obsidian-vault/VAULT.md) for vault location and layout conventions.

## Steps

1. Run `date +%Y-%m-%d` and `date +%H:%M` via Bash — never guess the time.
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

- **HH:MM**: value from `date +%H:%M` — never approximate
- **(~Xm)**: estimated duration from conversation length; append inline after the title
- **Session title**: 5–8 words, what was accomplished (not attempted)
- **What changed**: concrete outcomes only — files created/edited, features added, bugs fixed, configs changed
- **Key decisions**: non-obvious choices, tradeoffs, things future-you needs to know; omit if none
- **Files touched**: absolute or `~/`-relative paths; omit if none
- **Log**: reproduce every user and Claude turn verbatim, in order. Do not paraphrase, summarize, or skip turns.

## When to skip

Skip if the session was pure Q&A with no code changes, decisions, or config changes, and the user has not explicitly invoked `/save-session`.
