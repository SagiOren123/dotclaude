# dotclaude

Personal Claude Code workspace — skills, rules, and catalog management.

## Structure

See [`CLAUDE.md`](CLAUDE.md) for the workspace directory layout.

## Catalog

Skills and rules are tracked in `config/skills/*.yaml` and `config/rules/*.yaml` with an `installed` field. The `catalog` skill syncs `~/.claude/` against those picks — see [`custom/skills/catalog/SKILL.md`](custom/skills/catalog/SKILL.md) for what each value means and how to run it.

## Repos

External repos are listed in [`REPOS.md`](REPOS.md), with the clone commands to place them under `repos/`.

## Custom items

User-authored skills and rules live in `custom/` and are installed by the `catalog` skill — see [`CLAUDE.md`](CLAUDE.md) for how they are filed. The maintained inventories are [`config/skills/custom.yaml`](config/skills/custom.yaml) and [`config/rules/custom.yaml`](config/rules/custom.yaml).
