# Rules Catalog

Curated tracker per category — the source of truth for what's worth installing and what's actually installed in `~/.claude/rules/`. Each file is a tracker table (#, rule, why, source, path, **Status**), not a full listing of every rule that exists upstream.

## Status Values

The Status column records desired install state, which `/catalog sync` enforces against `~/.claude/`.

| Status | Meaning |
|---|---|
| `installed` | Should be present in `~/.claude/rules/` (sync installs it) |
| `not-installed` | Should not be installed (sync leaves it out) |

| Category | File |
|---|---|
| Universal | [universal.md](universal.md) |
| Languages | [languages.md](languages.md) |
| Web | [web.md](web.md) |
| Tooling | [tooling.md](tooling.md) |
| Domain-Specific | [domain-specific.md](domain-specific.md) |
| Custom | [custom.md](custom.md) |

## Workspace Source Projects

Where candidates for these picks are sourced from, if you want to browse beyond the curated list:

| Project | Path | What it contains |
|---|---|---|
| ECC common | `repos/everything-claude-code/rules/common/` | 10 universal rules for all projects |
| ECC languages | `repos/everything-claude-code/rules/<lang>/` | 12 language dirs × 5 rules each |
| ECC web | `repos/everything-claude-code/rules/web/` | 7 web/frontend-specific rules |
| ECC .claude/rules | `repos/everything-claude-code/.claude/rules/` | 2 project-local guardrail rules |
| ECC .cursor/rules | `repos/everything-claude-code/.cursor/rules/` | 45 Cursor IDE rule files (not currently tracked in picks) |
| WebGPU .cursor/rules | `repos/webgpu-claude-skill/.cursor/rules/` | 5 WebGPU Cursor rules (not currently tracked in picks) |
| OMC templates | `repos/oh-my-claudecode/templates/rules/` | 6 reusable rule templates |
| Remotion | `repos/everything-claude-code/skills/remotion-video-creation/rules/` | 27 Remotion domain rules |
| custom | `custom/rules/` | User-authored custom rules |
