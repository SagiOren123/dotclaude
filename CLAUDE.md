# dotclaude

Personal Claude Code workspace.

| Directory | What it is |
|---|---|
| `repos/` | External git-tracked Claude Code plugin/skill repos — all gitignored; see `repos/CLAUDE.md` for per-project commands |
| `config/` | Personal catalog: curated YAML trackers for skills and rules, each entry carrying a `status` field |
| `custom/` | User-authored custom skills and rules — canonical source for catalog installs; plus `custom/reference/` for idea/reference docs that are neither |
| `customRepos/` | Locally authored, self-contained packages: multiple skills plus their own `CLAUDE.md` and `tooling/`. Git-tracked (unlike `repos/`). |
| `research/` | Dated research into how the catalog itself should evolve — findings, sources, and standard proposals, not yet applied to `config/` |

## Repos

External repos are listed in [`REPOS.md`](REPOS.md) with clone commands. Clone into `repos/`:

```bash
cd repos && git clone <url>
```

All `repos/*` entries are gitignored — clone them locally as needed.

## Catalog

Skills and rules are tracked in `config/skills/*.yaml` and `config/rules/*.yaml` with a `status` field (`installed` / `not-installed`) recording the desired state that sync enforces. Use the `catalog` skill to sync `~/.claude/` against these picks — see [`custom/skills/catalog/SKILL.md`](custom/skills/catalog/SKILL.md) for the commands.

## Custom items

Authored skills and rules live in `custom/` and are the canonical source for catalog installs. The maintained inventories (the source of truth — keep these current, don't duplicate the lists here):

- Skills → [`config/skills/custom.yaml`](config/skills/custom.yaml)
- Rules → [`config/rules/custom.yaml`](config/rules/custom.yaml)

Not tracked in the catalog:

| Item | Type | Source |
|---|---|---|
| `statusline.sh` | script | `custom/statusline/statusline.sh` — symlinked from `~/.claude/statusline.sh` |
| `llm-wiki.md` | reference doc | `custom/reference/llm-wiki.md` — a pattern to share with an agent, not a skill to install |
