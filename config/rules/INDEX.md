# Rules Catalog

Organized index of all Claude Code rules across the workspace.
Each category links to a README with the full rule list.
`picks/` contains top-5 picks per category for active tracking.

| Category | Rules | Source(s) | README |
|---|---|---|---|
| Universal | 10 | ECC common/ | [universal/](universal/README.md) |
| Languages | 60 | ECC rules/<lang>/ | [languages/](languages/README.md) |
| Web | 7 | ECC rules/web/ | [web/](web/README.md) |
| Tooling | 8 | ECC .claude/rules/, OMC templates | [tooling/](tooling/README.md) |
| Cursor | 50 | ECC .cursor/rules/, webgpu .cursor/rules/ | [cursor/](cursor/README.md) |
| Domain-Specific | 32 | Remotion skill, WebGPU skill | [domain-specific/](domain-specific/README.md) |
| Custom | 2 | custom | [custom/](custom/README.md) |
| **Best Practices** | top 5×6 | curated | [picks/](picks/SKILL.md) |

## Workspace Source Projects

| Project | Path | What it contains |
|---|---|---|
| ECC common | `repos/everything-claude-code/rules/common/` | 10 universal rules for all projects |
| ECC languages | `repos/everything-claude-code/rules/<lang>/` | 12 language dirs × 5 rules each |
| ECC web | `repos/everything-claude-code/rules/web/` | 7 web/frontend-specific rules |
| ECC .claude/rules | `repos/everything-claude-code/.claude/rules/` | 2 project-local guardrail rules |
| ECC .cursor/rules | `repos/everything-claude-code/.cursor/rules/` | 45 Cursor IDE rule files |
| WebGPU .cursor/rules | `repos/webgpu-claude-skill/.cursor/rules/` | 5 WebGPU Cursor rules |
| OMC templates | `repos/oh-my-claudecode/templates/rules/` | 6 reusable rule templates |
| Remotion | `repos/everything-claude-code/skills/remotion-video-creation/rules/` | 27 Remotion domain rules |
| custom | `custom/rules/` | User-authored custom rules |
