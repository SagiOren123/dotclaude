# config

Personal Claude Code configuration catalog — curated top picks for skills and rules, tracked with a Status column against what's actually installed in `~/.claude/`.

| Section | Path |
|---|---|
| Skills picks | [skills/INDEX.md](skills/INDEX.md) |
| Rules picks | [rules/INDEX.md](rules/INDEX.md) |

## Quick Links

### Skills top picks
- [AI Agents](skills/ai-agents.md)
- [Frontend](skills/frontend.md)
- [Backend](skills/backend.md)
- [Testing](skills/testing.md)
- [Security](skills/security.md)
- [DevOps](skills/devops.md)
- [Languages](skills/languages.md)
- [Content & Writing](skills/content-writing.md)
- [Product Management](skills/product-management.md)
- [CLI Tools](skills/cli-tools.md)
- [Productivity](skills/productivity.md)
- [Engineering Workflow](skills/engineering-workflow.md)
- [Custom](skills/custom.md)
- [Matt Pocock (cross-cutting)](skills/matt-pocock.md)
- [Agent Orchestration & Self-Improvement (cross-cutting)](skills/agent-orchestration.md)

### Rules top picks
- [Universal](rules/universal.md)
- [Languages](rules/languages.md)
- [Web](rules/web.md)
- [Tooling](rules/tooling.md)
- [Domain-Specific](rules/domain-specific.md)
- [Custom](rules/custom.md)

## Catalog Management

Use the `catalog` skill to sync `~/.claude/` with the top picks:
- `/catalog diff` — show what's installed vs top picks
- `/catalog sync` — remove unlisted, install all top picks
- `/catalog status <name> <status>` — update a skill/rule's status
- `/catalog audit` — summary count by status
