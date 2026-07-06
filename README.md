# dotclaude

Personal Claude Code workspace — skills, rules, and catalog management.

## Structure

| Directory | Contents |
|---|---|
| `repos/` | External Claude Code skill/plugin repos (gitignored except `other-skills`) |
| `config/` | Personal catalog: curated top-picks tracker for skills and rules, with a Status column |
| `custom/` | User-authored custom skills and rules — canonical source for installs |

## Catalog

Skills and rules are tracked in `config/skills/*.md` and `config/rules/*.md` with a Status column (`enabled` / `disabled`). The `catalog` skill syncs `~/.claude/` against these picks.

```
/catalog audit       — show enabled/disabled counts
/catalog diff        — compare installed vs top picks
/catalog sync        — remove unlisted, install all top picks
/catalog install X   — install a single skill
```

## Repos

External repos are listed in [`REPOS.md`](REPOS.md) with clone commands. Clone into `repos/`:

```bash
cd repos && git clone <url>
```

## Custom items

User-authored skills and rules live in `custom/` and are installed by the `catalog` skill.

| Item | Type | Source | Installed at |
|---|---|---|---|
| `catalog` | skill | `custom/skills/catalog/` | `~/.claude/skills/catalog/` |
| `obsidian-session-log.md` | rule | `custom/rules/obsidian-session-log.md` | `~/.claude/rules/obsidian-session-log.md` |
| `skill-catalog-ref.md` | rule | `custom/rules/skill-catalog-ref.md` | `~/.claude/rules/skill-catalog-ref.md` |
| `biome-hooks.md` | rule (disabled, superseded by `biome-hooks` skill) | `custom/rules/deprecated/biome-hooks.md` | — |
