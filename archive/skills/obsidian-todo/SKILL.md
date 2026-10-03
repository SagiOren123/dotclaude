---
name: obsidian-todo
description: Create and edit todo notes in the Obsidian vault (~/gitClones/codex) using the Templates/Todo.md schema — assign a unique gapped priority, keep the `updated` timestamp current, and append a done-timestamp when checking off a task. Use when the user wants to add a todo, create a new todo note, mark a task or todo done, or change a todo's priority or status.
---

# Obsidian Todo

Todo notes live in `Todos/` and follow the schema in `Templates/Todo.md` — read that file each time rather than assuming its fields, since it's the single source of truth and may change. Timestamp format comes from `.obsidian/templates.json` (`dateFormat`/`timeFormat`) — read it rather than hardcoding, so the skill stays in sync if the user changes it. For the rest of the vault's folder layout (if a todo needs to link to or reference notes outside `Todos/`), see [../obsidian-vault/VAULT.md](../obsidian-vault/VAULT.md).

## Create a new todo note

1. Read `Templates/Todo.md` for the current frontmatter fields and section order.
2. Decide quick-capture vs. sharpen. If the user's request already signals which one they want (e.g. "just jot down...", "quickly add a todo for..." → quick; "let's flesh this out", "help me think through..." → sharpen), skip straight to that mode. Otherwise ask: "Quick note, or want to sharpen this now?"
   - **Quick note**: use whatever the user already said as the raw `Description`/`Tasks` content, then continue to step 3.
   - **Sharpen now**: ask which style — a **lightweight interview** (a handful of targeted questions, one at a time, covering the concrete outcome, the first actionable tasks, and any references/constraints — scoped only to this note's Description/Tasks/References) or the **full `/grilling` flow** (hand off to the `grilling` skill: interview one question at a time, recommend an answer, walk the full design tree until the user confirms shared understanding). Fold the resolved answers into `Description`/`Tasks`/`References`, then continue to step 3.
3. Read `.obsidian/templates.json` for `dateFormat`/`timeFormat`; generate `created`/`updated` as the current date+time in that exact format.
4. Find every existing `priority:` value across `Todos/*.md` frontmatter. If the user didn't give a priority, assign the next gap of 10 above the highest existing value (e.g. existing 10/20/30 → new note gets 40). Lower number = higher priority.
5. Fill in `tags` (default `[todo]` plus anything the user mentions), `status: open` unless told otherwise, `project` as a `[[wikilink]]` if the user names a related note, and the `Description`/`References`/`Tasks` content resolved in step 2 (`Tasks` ordered top-to-bottom by priority/sequence).
6. Write the note to `Todos/<Title Case Name>.md`.

Completion: the file exists, its frontmatter parses, and its `priority` doesn't collide with any other note in `Todos/`.

## Edit a todo note

- **Check off a task**: flip to `- [x]` and append `(done: <date> <time>)` in the vault's configured format on the same line.
- **Change priority**: re-scan `Todos/*.md` first — if the new number collides with another note, pick the nearest free gap instead of silently overwriting the collision.
- **Change status**: update the `status` field (`open` / `in-progress` / `done` / `cancelled`).
- **Add a task or reference**: append to the relevant section, keeping task order = priority/sequence.

Any edit bumps `updated` to the current timestamp — this is the one piece of upkeep Obsidian itself won't do without a plugin, so the skill is what keeps it honest.

Completion: `updated` reflects the edit just made, and the edited line/field matches what was asked.
