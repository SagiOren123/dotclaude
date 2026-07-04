# dotclaude

Personal Claude Code workspace.

| Directory | What it is |
|---|---|
| `repos/` | External git-tracked Claude Code plugin/skill repos — gitignored except `repos/other-skills`; see `repos/CLAUDE.md` for per-project commands |
| `config/` | Personal catalog: skills index, rules index, top-picks tracker with Status column |
| `custom/` | User-authored custom skills and rules — canonical source for catalog installs |

## Repos

External repos are listed in [`REPOS.md`](REPOS.md) with clone commands. Clone into `repos/`:

```bash
cd repos && git clone <url>
```

All `repos/*` entries are gitignored except `repos/other-skills` (locally created, no remote).

## Catalog

Skills and rules are tracked in `config/picks/` with a Status column (`active` / `exploring` / `paused` / `not-installed`). Use the `catalog` skill to sync `~/.claude/` against these picks:

```
/catalog diff        — compare installed vs top picks
/catalog sync        — remove unlisted, install all top picks
/catalog audit       — show active/not-installed counts
/catalog install X   — install a single skill or rule
```

## Custom items

| Item | Type | Source |
|---|---|---|
| `catalog` | skill | `custom/skills/catalog/` |
| `sharpening-wording` | skill | `custom/skills/sharpening-wording/` |
| `obsidian-session-log.md` | rule | `custom/rules/obsidian-session-log.md` |
| `skill-catalog-ref.md` | rule | `custom/rules/skill-catalog-ref.md` |
| `biome-hooks.md` | rule | `config/rules/custom/biome-hooks.md` |
| `statusline.sh` | script | `custom/statusline/statusline.sh` — symlinked from `~/.claude/statusline.sh` |
