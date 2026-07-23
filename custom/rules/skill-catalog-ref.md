# Skill & Rules Catalog Reference

Always-on pointer for where the personal catalogs live and when to open them.

Canonical layout and sync (home-absolute so this still resolves after install into `~/.claude/rules/`):

| Resource | Path |
|---|---|
| Config root / indexes | `~/gitClones/dotclaude/config/` — start at `INDEX.md` |
| Catalog sync | `~/gitClones/dotclaude/custom/skills/catalog/SKILL.md` |

## When to Consult

- User asks "what skills do I have available?" or "what can you do?" → read `~/gitClones/dotclaude/config/skills/*.yaml`
- User wants to install, remove, or sync skills/rules → invoke the `catalog` skill
- Suggesting a skill for a task → check if it exists in the catalog before recommending installation
- User asks about rules for a language or domain → check `~/gitClones/dotclaude/config/rules/<category>.yaml`
