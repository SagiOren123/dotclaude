# dotclaude

Personal Claude Code workspace.

| Directory | What it is |
|---|---|
| `repos/` | External git-tracked Claude Code plugin/skill repos — gitignored except `repos/other-skills`; see `repos/CLAUDE.md` for per-project commands |
| `config/` | Personal catalog: curated top-picks tracker for skills and rules, with a Status column |
| `custom/` | User-authored custom skills and rules — canonical source for catalog installs |
| `research/` | Dated research into how the catalog itself should evolve — findings, sources, and standard proposals, not yet applied to `config/` |

## Repos

External repos are listed in [`REPOS.md`](REPOS.md) with clone commands. Clone into `repos/`:

```bash
cd repos && git clone <url>
```

All `repos/*` entries are gitignored except `repos/other-skills` (locally created, no remote).

## Catalog

Skills and rules are tracked in `config/skills/*.md` and `config/rules/*.md` with a Status column (`enabled` / `disabled`). Use the `catalog` skill to sync `~/.claude/` against these picks:

```
/catalog diff        — compare installed vs top picks
/catalog sync        — remove unlisted, install all top picks
/catalog audit       — show enabled/disabled counts
/catalog install X   — install a single skill or rule
```

## Custom items

| Item | Type | Source |
|---|---|---|
| `catalog` | skill | `custom/skills/catalog/` |
| `sharpening-wording` | skill | `custom/skills/sharpening-wording/` |
| `refactoring-pass` | skill (adapted from `agent-rules-books`) | `custom/skills/refactoring-pass/` |
| `legacy-code-changes` | skill (adapted from `agent-rules-books`) | `custom/skills/legacy-code-changes/` |
| `obsidian-session-log.md` | rule | `custom/rules/obsidian-session-log.md` |
| `skill-catalog-ref.md` | rule | `custom/rules/skill-catalog-ref.md` |
| `biome-hooks.md` | rule (disabled, superseded by `biome-hooks` skill) | `custom/rules/deprecated/biome-hooks.md` |
| `statusline.sh` | script | `custom/statusline/statusline.sh` — symlinked from `~/.claude/statusline.sh` |
