# Rules Catalog

Curated tracker per category — the source of truth for what's worth installing and what's actually installed in `~/.claude/rules/`. Each file is a YAML tracker: a top-level `entries:` list of rows (`name`, `path`, `install`, `source`, `status`, `why`), not a full listing of every rule that exists upstream. The `install` prefix (`rules/ecc/<lang>`, `rules/ecc/<dir>/<file>`, `rules/<file>`) determines where each rule lands under `~/.claude/rules/`.

## Status Values

The `status` field records desired install state, which `/catalog sync` enforces against `~/.claude/`.

| Status | Meaning |
|---|---|
| `installed` | Should be present in `~/.claude/rules/` (sync installs it) |
| `not-installed` | Should not be installed (sync leaves it out) |

| Category | File |
|---|---|
| Universal | [universal.yaml](universal.yaml) |
| Languages | [languages.yaml](languages.yaml) |
| Web | [web.yaml](web.yaml) |
| Tooling | [tooling.yaml](tooling.yaml) |
| Domain-Specific | [domain-specific.yaml](domain-specific.yaml) |
| Custom | [custom.yaml](custom.yaml) |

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
