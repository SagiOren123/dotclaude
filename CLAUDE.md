# dotclaude

Personal Claude Code workspace.

| Directory | What it is |
|---|---|
| `repos/` | External git-tracked Claude Code plugin/skill repos — all gitignored; see `repos/CLAUDE.md` for per-project commands. Clone list: [`REPOS.md`](REPOS.md). |
| `config/` | Personal catalog: curated YAML trackers for skills and rules. Sync: [`custom/skills/catalog/SKILL.md`](custom/skills/catalog/SKILL.md). |
| `custom/` | User-authored custom skills, rules, and agents — canonical source for catalog installs; plus `custom/reference/` for idea/reference docs that are neither |
| `customRepos/` | Locally authored, self-contained packages — see **Custom Package** in [`CONTEXT.md`](CONTEXT.md). Git-tracked (unlike `repos/`). |
| `research/` | Dated research into how the catalog itself should evolve — findings, sources, and standard proposals; some applied into `config/`, some not |

## Custom items

Skills and rules live in `custom/` for any of three reasons: authored here, adopted after the upstream repo dropped them, or copied out of a repo so they could be modified. Whichever the reason, `custom/` is the canonical source for their catalog installs — to change one, edit it under `custom/` and sync; never edit the copy in `~/.claude/`.

**A row's tracker is decided by its `source`, not its topic.** Every row sourced from `custom/` belongs in the custom inventory below, even when a topical tracker looks like a better fit — a custom skill with two plausible homes is how the same row once got listed twice. Sync now reports such a pair as a duplicate and installs neither, but the filing rule is what keeps it from happening. [`custom/skills/catalog/tooling/catalog.test.ts`](custom/skills/catalog/tooling/catalog.test.ts) enforces that filing both ways (`custom/` sources only in `custom.yaml`, and `custom.yaml` only `custom/` sources). Topical trackers carry `repos/` and `customRepos/` sources only — a convention, not covered by that test.

The maintained inventories (the source of truth — keep these current, don't duplicate the lists here):

- Skills → [`config/skills/custom.yaml`](config/skills/custom.yaml)
- Rules → [`config/rules/custom.yaml`](config/rules/custom.yaml)

Not tracked in the catalog:

| Item | Type | Source |
|---|---|---|
| `CLAUDE.md` | global user memory | `custom/CLAUDE.md` — copy of `~/.claude/CLAUDE.md` (env, codegraph/graphify routing) |
| `statusline.sh` | script | `custom/statusline/statusline.sh` — symlinked from `~/.claude/statusline.sh` |
| `llm-wiki.md` | reference doc | `custom/reference/llm-wiki.md` — a pattern to share with an agent, not a skill to install |
