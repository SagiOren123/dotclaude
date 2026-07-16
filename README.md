# dotclaude

Personal Claude Code workspace — skills, rules, and catalog management.

## Structure

| Directory | Contents |
|---|---|
| `repos/` | External Claude Code skill/plugin repos (gitignored except `other-skills`) |
| `config/` | Personal catalog: curated catalog tracker for skills and rules, with a Status column |
| `custom/` | User-authored custom skills and rules — canonical source for installs |
| `customRepos/` | Locally authored self-contained packages (skills + own rules + tooling), git-tracked |

## Catalog

Skills and rules are tracked in `config/skills/*.md` and `config/rules/*.md` with a Status column (`installed` / `not-installed`) recording the desired state that sync enforces. The `catalog` skill syncs `~/.claude/` against these picks.

```
/catalog audit       — show installed/not-installed counts
/catalog diff        — compare installed vs catalog
/catalog sync        — remove unlisted, install all tracked picks
/catalog install X   — install a single skill
```

## Repos

External repos are listed in [`REPOS.md`](REPOS.md) with clone commands. Clone into `repos/`:

```bash
cd repos && git clone <url>
```

## Custom items

User-authored skills and rules live in `custom/` and are installed by the `catalog` skill. The maintained inventories are [`config/skills/custom.md`](config/skills/custom.md) and [`config/rules/custom.md`](config/rules/custom.md).
