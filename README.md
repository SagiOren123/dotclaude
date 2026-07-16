# dotclaude

Personal Claude Code workspace — skills, rules, and catalog management.

## Structure

See [`CLAUDE.md`](CLAUDE.md) for the workspace directory layout.

## Catalog

Skills and rules are tracked in `config/skills/*.yaml` and `config/rules/*.yaml` with a `status` field (`installed` / `not-installed`) recording the desired state that sync enforces. The `catalog` skill syncs `~/.claude/` against these picks — see [`custom/skills/catalog/SKILL.md`](custom/skills/catalog/SKILL.md) for the commands.

## Repos

External repos are listed in [`REPOS.md`](REPOS.md) with clone commands. Clone into `repos/`:

```bash
cd repos && git clone <url>
```

## Custom items

User-authored skills and rules live in `custom/` and are installed by the `catalog` skill. The maintained inventories are [`config/skills/custom.yaml`](config/skills/custom.yaml) and [`config/rules/custom.yaml`](config/rules/custom.yaml).
