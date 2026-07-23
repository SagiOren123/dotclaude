# Rules Catalog

Curated tracker per category — the source of truth for what's worth installing and the desired install state for `~/.claude/rules/` (enforced by sync). Each file is a YAML tracker: a top-level `entries:` list of rows (`name`, optional `description`, `installed`, `source`, `path`), not a full listing of every rule that exists upstream. The `path` prefix (`rules/ecc/<lang>`, `rules/ecc/<dir>/<file>`, `rules/<file>`) determines where each rule lands under `~/.claude/rules/`.

## `installed` field

Records desired install state, which sync enforces against `~/.claude/`. What sync does with each
value is specified once, in [`custom/skills/catalog/SKILL.md`](../../custom/skills/catalog/SKILL.md).

| Category | File |
|---|---|
| Universal | [universal.yaml](universal.yaml) |
| Languages | [languages.yaml](languages.yaml) |
| Web | [web.yaml](web.yaml) |
| Tooling | [tooling.yaml](tooling.yaml) |
| Domain-Specific | [domain-specific.yaml](domain-specific.yaml) |
| Custom | [custom.yaml](custom.yaml) |

## Workspace Source Projects

Where candidates for these picks are sourced from, if you want to browse beyond the curated list.
`repos/*` rows carry no counts — they are external clones that change on every pull, so count them
when you need one. Rule files are `.md` or `.mdc`, and a dir may also hold a README or an `assets/`
subdir, so exclude those:

```bash
find <path> -maxdepth 1 -type f -name '*.md*' ! -name 'README*' | wc -l
```

| Project | Path | What it contains |
|---|---|---|
| ECC common | `repos/everything-claude-code/rules/common/` | Universal rules for all projects |
| ECC languages | `repos/everything-claude-code/rules/<lang>/` | One dir per language, a handful of rules each |
| ECC web | `repos/everything-claude-code/rules/web/` | Web/frontend-specific rules |
| ECC .claude/rules | `repos/everything-claude-code/.claude/rules/` | Project-local guardrail rules |
| ECC .cursor/rules | `repos/everything-claude-code/.cursor/rules/` | Cursor IDE rule files (not currently tracked in picks) |
| WebGPU .cursor/rules | `repos/webgpu-claude-skill/.cursor/rules/` | WebGPU Cursor rules — tracked in [`domain-specific.yaml`](domain-specific.yaml) (currently `installed: false`) |
| OMC templates | `repos/oh-my-claudecode/templates/rules/` | Reusable rule templates |
| Remotion | `repos/everything-claude-code/skills/remotion-video-creation/rules/` | Remotion domain rules |
| custom | `custom/rules/` | User-authored custom rules |
