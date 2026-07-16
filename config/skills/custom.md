# Custom Skills

User-created skills not sourced from any external repo. Category total is only 10, so all of them are tracked here rather than a top-10 subset.

| # | Skill | Why | Source | Path | Status |
|---|---|---|---|---|---|
| 1 | catalog | Manages sync of ~/.claude against top-picks — required for all catalog operations (diff, install, remove, audit) | custom | `custom/skills/catalog/` | installed |
| 2 | biome-hooks | Single-tool format+lint setup for JS/TS — replaces Prettier+ESLint, wires PostToolUse hooks | custom | `custom/skills/biome-hooks/` | installed |
| 3 | obsidian-syntax | OFM syntax reference for writing/auditing vault notes — wikilinks, embeds, callouts, tags, tables, Mermaid, math | custom | `custom/skills/obsidian/obsidian-syntax/` | installed |
| 4 | obsidian-vault | Search, create, and manage notes in the Obsidian vault with wikilinks and index notes | custom | `custom/skills/obsidian/obsidian-vault/` | installed |
| 5 | obsidian-todo | Create and edit todo notes in the Obsidian vault using the Templates/Todo.md schema | custom | `custom/skills/obsidian/obsidian-todo/` | installed |
| 6 | save-session | Logs session summary + full conversation transcript to Obsidian vault | custom | `custom/skills/obsidian/save-session/` | installed |
| 7 | sharpening-wording | Sharpens vague wording into precise, information-dense phrasing for tech/dev writing, CLAUDE.md rules, and agent prompts, on-demand only | custom | `custom/skills/sharpening-wording/` | installed |
| 8 | refactoring-pass | Small-step, behavior-preserving refactoring discipline distilled from Fowler — cleanup before/after a feature or bug fix when structural friction blocks the work | custom (adapted from `agent-rules-books`) | `custom/skills/refactoring-pass/` | installed |
| 9 | legacy-code-changes | Legacy-code discipline distilled from Feathers — gain control via characterization tests and seams before changing code whose behavior is unclear or untested | custom (adapted from `agent-rules-books`) | `custom/skills/legacy-code-changes/` | installed |
| 10 | cold-warm-review | Dual-perspective pre-ship review — parallel COLD (no-context, fact-verifying) + WARM (full-context, intent/delivery) reviewers, merge by severity, stop for approval, then apply | custom | `custom/skills/cold-warm-review/` | installed |
