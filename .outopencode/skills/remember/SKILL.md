---
name: remember
description: Save session state for clean continuation next session.
---

Write a handoff note so the next session can continue cleanly. Use your knowledge of the current session — you were here. Write in first person ("I").

**Path:** `{project_root}/.opencode-memory/remember.md`

This is opencode's own memory directory — the same one the `remember` plugin uses (its `data_dir`, default `.opencode-memory/`). Keep this handoff there, not in Claude Code's `.remember/`, so the two tools stay separate. If you have changed the plugin's `data_dir`, write the handoff under that directory instead.

**If the file already exists, Read it first before Writing.**

Format:

```
# Handoff

## State
{What's done, what's not. Files, MRs, decisions. 2-4 lines max.}

## Next
{What to pick up. Priority order. 1-3 items.}

## Context
{Non-obvious gotchas, blockers, preferences from this session. Skip if nothing.}
```

Rules:

- Under 20 lines total
- Specific: file paths, MR numbers, branch names
- Forward-looking — the next session doesn't care about the journey
- If nothing meaningful to hand off, write: "No active work."

Say "Saved." when done — nothing else.
