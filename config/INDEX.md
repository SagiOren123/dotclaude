# config

Personal Claude Code configuration catalog — skills, rules, and curated top picks.

| Section | Description | Path |
|---|---|---|
| Skills catalog | Full index of all available skills by category | [skills/](skills/INDEX.md) |
| Rules catalog | Full index of all available rules by category | [rules/INDEX.md](rules/INDEX.md) |
| Top picks | Curated top-5 tracker per category (skills + rules) | [picks/](picks/) |

## Quick Links

### Skills top picks
- [AI Agents](picks/skills/ai-agents.md)
- [Frontend](picks/skills/frontend.md)
- [Backend](picks/skills/backend.md)
- [Testing](picks/skills/testing.md)
- [Security](picks/skills/security.md)
- [DevOps](picks/skills/devops.md)
- [Languages](picks/skills/languages.md)
- [Content & Writing](picks/skills/content-writing.md)
- [Product Management](picks/skills/product-management.md)
- [CLI Tools](picks/skills/cli-tools.md)
- [Productivity](picks/skills/productivity.md)
- [Engineering Workflow](picks/skills/engineering-workflow.md)
- [Custom](picks/skills/custom.md)
- [Matt Pocock (cross-cutting)](picks/skills/matt-pocock.md)

### Rules top picks
- [Universal](picks/rules/universal.md)
- [Languages](picks/rules/languages.md)
- [Web](picks/rules/web.md)
- [Tooling](picks/rules/tooling.md)
- [Domain-Specific](picks/rules/domain-specific.md)
- [Custom](picks/rules/custom.md)

## Catalog Management

Use the `catalog` skill to sync `~/.claude/` with the top picks:
- `/catalog diff` — show what's installed vs top picks
- `/catalog sync` — remove unlisted, install all top picks
- `/catalog status <name> <status>` — update a skill/rule's status
- `/catalog audit` — summary count by status
