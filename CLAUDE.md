# dotclaude

Personal Claude Code workspace.

| Directory | What it is |
|---|---|
| `repos/` | External git-tracked Claude Code plugin/skill repos — all gitignored; see `repos/CLAUDE.md` for per-project commands |
| `config/` | Personal catalog: curated YAML trackers for skills and rules, each entry carrying an `installed` field |
| `custom/` | User-authored custom skills and rules — canonical source for catalog installs; plus `custom/reference/` for idea/reference docs that are neither |
| `customRepos/` | Locally authored, self-contained packages: multiple skills plus their own `CLAUDE.md` and `tooling/`. Git-tracked (unlike `repos/`). |
| `research/` | Dated research into how the catalog itself should evolve — findings, sources, and standard proposals, not yet applied to `config/` |

## Repos

External repos are listed in [`REPOS.md`](REPOS.md), with the clone commands to place them under `repos/`. All `repos/*` entries are gitignored — clone them locally as needed.

## Catalog

Skills and rules are tracked in `config/skills/*.yaml` and `config/rules/*.yaml` with an `installed` field (`true` / `false`) recording the desired state that sync enforces. Use the `catalog` skill to sync `~/.claude/` against these picks — see [`custom/skills/catalog/SKILL.md`](custom/skills/catalog/SKILL.md) for the commands.

## Custom items

Skills and rules live in `custom/` for any of three reasons: authored here, adopted after the upstream repo dropped them, or copied out of a repo so they could be modified. Whichever the reason, `custom/` is the canonical source for their catalog installs — to change one, edit it under `custom/` and sync; never edit the copy in `~/.claude/`.

**A row's tracker is decided by its `source`, not its topic.** Every row sourced from `custom/` belongs in the custom inventory below, even when a topical tracker looks like a better fit — a custom skill with two plausible homes is how the same row once got listed twice, and sync would then let file order decide which `installed` value wins. Topical trackers carry `repos/` and `customRepos/` sources only. [`custom/skills/catalog/tooling/catalog.test.ts`](custom/skills/catalog/tooling/catalog.test.ts) enforces this in both directions.

The maintained inventories (the source of truth — keep these current, don't duplicate the lists here):

- Skills → [`config/skills/custom.yaml`](config/skills/custom.yaml)
- Rules → [`config/rules/custom.yaml`](config/rules/custom.yaml)

Not tracked in the catalog:

| Item | Type | Source |
|---|---|---|
| `statusline.sh` | script | `custom/statusline/statusline.sh` — symlinked from `~/.claude/statusline.sh` |
| `llm-wiki.md` | reference doc | `custom/reference/llm-wiki.md` — a pattern to share with an agent, not a skill to install |
