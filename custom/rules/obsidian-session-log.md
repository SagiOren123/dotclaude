# Obsidian Session Logging

## Rule

At the natural end of every session — when the user signals they are done, or when the
conversation is clearly wrapping up — write a session summary to the Obsidian vault.

**Target file:** `~/gitClones/codex/claude/sessions/YYYY-MM-DD.md`
(use today's actual date, e.g. `2026-05-09.md`)

---

## Append vs Create

- If the file **does not exist**: create it with a `# Sessions — YYYY-MM-DD` heading, then write the summary block.
- If the file **already exists** (another session ran today): append a `---` separator followed by the new summary block. Never overwrite.

---

## Summary Format

```
## HH:MM — <one-line session title>  (~Xm)

**Working dir:** `<absolute path of primary working directory>`

**What changed:**
- <concrete outcome 1>
- <concrete outcome 2>

**Key decisions:**
- <decision or finding worth preserving> (omit section if none)

**Files touched:**
- `<path>` (omit section if none)
```

- **HH:MM**: exact local time — run `date +%H:%M` via Bash and use that value. Never guess or approximate.
- **(~Xm)**: approximate session duration in minutes (or hours if long), estimated from conversation length and context. Append inline after the title.
- **Session title**: 5–8 words describing what was accomplished, not what was attempted
- **What changed**: concrete outcomes only — files created/edited, features added, bugs fixed, configs changed
- **Key decisions**: non-obvious choices made, tradeoffs accepted, things future-you needs to know
- **Files touched**: absolute or `~/`-relative paths of every file written or meaningfully edited

---

## When to Skip

Skip logging if the entire session was:
- Pure Q&A with no code changes, no decisions, and no configuration changes
- A single one-liner answer

If anything was built, decided, configured, or debugged — log it.

---

## Tool to Use

Use the **Write** tool if the file does not exist.
Use the **Edit** tool (appending to end of file) or **Write** (full rewrite with appended block)
if the file already exists — do not lose earlier entries.

Check for existence with a `ls` Bash call before deciding which tool to use.
