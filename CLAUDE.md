# dotclaude

Personal Claude Code workspace.

| Directory | What it is |
|---|---|
| `repos/` | External git-tracked Claude Code plugin/skill repos — gitignored except `repos/other-skills`; see `repos/CLAUDE.md` for per-project commands |
| `config/` | Personal catalog: curated catalog tracker for skills and rules, with a Status column |
| `custom/` | User-authored custom skills and rules — canonical source for catalog installs |
| `customRepos/` | Locally authored, self-contained packages: multiple skills plus their own `CLAUDE.md` and `tooling/`. Git-tracked (unlike `repos/`). |
| `research/` | Dated research into how the catalog itself should evolve — findings, sources, and standard proposals, not yet applied to `config/` |

## Repos

External repos are listed in [`REPOS.md`](REPOS.md) with clone commands. Clone into `repos/`:

```bash
cd repos && git clone <url>
```

All `repos/*` entries are gitignored except `repos/other-skills` (locally created, no remote).

## Catalog

Skills and rules are tracked in `config/skills/*.md` and `config/rules/*.md` with a Status column (`installed` / `not-installed`) recording the desired state that sync enforces. Use the `catalog` skill to sync `~/.claude/` against these picks:

```
/catalog diff        — compare installed vs catalog
/catalog sync        — remove unlisted, install all tracked picks
/catalog audit       — show installed/not-installed counts
/catalog install X   — install a single skill or rule
```

## Custom items

Authored skills and rules live in `custom/` and are the canonical source for catalog installs. The maintained inventories (the source of truth — keep these current, don't duplicate the lists here):

- Skills → [`config/skills/custom.md`](config/skills/custom.md)
- Rules → [`config/rules/custom.md`](config/rules/custom.md)

Not tracked in the catalog:

| Item | Type | Source |
|---|---|---|
| `statusline.sh` | script | `custom/statusline/statusline.sh` — symlinked from `~/.claude/statusline.sh` |
