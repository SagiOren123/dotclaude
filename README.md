# dotclaude

Personal Claude Code workspace — skills, rules, and catalog management.

## Structure

| Directory | Contents |
|---|---|
| `repos/` | External Claude Code skill/plugin repos (gitignored except `other-skills`) |
| `config/` | Personal catalog: skills index, rules index, and top-picks tracker |
| `custom/` | User-authored custom skills and rules — canonical source for installs |

## Catalog

Skills and rules are tracked in `config/picks/` with a Status column (`active` / `exploring` / `paused` / `not-installed`). The `catalog` skill syncs `~/.claude/` against these picks.

```
/catalog audit       — show active/not-installed counts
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

User-authored skills and rules live in `custom/` and are installed by the `catalog` skill:

| Item | Type | Installed at |
|---|---|---|
| `catalog` | skill | `~/.claude/skills/catalog/` |
| `obsidian-session-log.md` | rule | `~/.claude/rules/obsidian-session-log.md` |
| `skill-catalog-ref.md` | rule | `~/.claude/rules/skill-catalog-ref.md` |
