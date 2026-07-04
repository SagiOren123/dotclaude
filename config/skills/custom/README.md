# Custom Skills

User-authored skills that live in `custom/skills/` at the workspace root. These are not sourced from any external repo — they were created specifically for this setup.

| Skill | Description | Source | Path |
|---|---|---|---|
| catalog | Manages sync of `~/.claude/skills/` and `~/.claude/rules/` against the top-picks tracker — diff, install, remove, audit | custom | `custom/skills/catalog/` |
| biome-hooks | Set up Biome as the single format+lint tool for JS/TS projects and wire PostToolUse hooks | custom | `custom/skills/biome-hooks/` |
| obsidian-syntax | Write and audit Obsidian Flavored Markdown syntax — wikilinks, embeds, callouts, tags, tables, Mermaid, math | custom | `custom/skills/obsidian/obsidian-syntax/` |
| obsidian-vault | Search, create, and manage notes in the Obsidian vault with wikilinks and index notes | custom | `custom/skills/obsidian/obsidian-vault/` |
| obsidian-todo | Create and edit todo notes in the Obsidian vault using the Templates/Todo.md schema — unique gapped priority, done-timestamps, `updated` upkeep | custom | `custom/skills/obsidian/obsidian-todo/` |
| save-session | Write a session summary + full conversation log to the Obsidian vault | custom | `custom/skills/obsidian/save-session/` |
| sharpening-wording | Sharpens vague wording into precise, information-dense phrasing for tech/dev writing, CLAUDE.md rules, and agent prompts — on-demand only | custom | `custom/skills/sharpening-wording/` |
