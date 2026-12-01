# dotclaude

Personal Claude Code setup. The folder a tool sits in decides whether it is installed.

| Path | What it is |
|---|---|
| `config/` | The installed set. `./sync.sh` symlinks it into `~/.claude`. Index: [`config/index.md`](config/index.md) |
| `sync.sh` | Links `config/` into `~/.claude`, prunes links whose target left `config/`, reinstalls local plugins. `./sync.sh --help` |
| `config/home/` | Files linked to the top level of `~/.claude` (`CLAUDE.md`, `cli-tools.md`, `statusline.sh`, `bin/` scripts, and your own `settings.json` if present: gitignored) |
| `config/plugins/` | Local plugins, served by the `dotclaude` marketplace ([`.claude-plugin/marketplace.json`](.claude-plugin/marketplace.json)) |
| `repos/` | Gitignored upstream clones that `config/` vendors from. Clone list: [`REPOS.md`](REPOS.md) |
| `docs/` | The work pipeline: its flow map ([`docs/flow.md`](docs/flow.md)) and its checks ([`docs/checks.md`](docs/checks.md)) |

## Working here

- **Install / uninstall** = add or delete the tool (or a whole package folder) in `config/` with its `index.md` row, then run `./sync.sh`. Nothing else installs anything. A deleted tool is archived: git history keeps it. To restore one, find the deleting commit (`git log --diff-filter=D -- <path>`) and run `git restore --source=<hash>^ -- <path>`; the tag `archive-final` holds the old `archive/` folder.
- **Edit in this repo.** `~/.claude/skills/<name>` etc. are symlinks here, so either path edits the same file. Local plugins are the exception: they run from a cached copy, so re-run `./sync.sh` after editing one.
- **`index.md` is the only list of tools.** Every tool in `config/` has exactly one row, under the heading for its type: name, path, source, one-line description. Add, move or delete the row in the same change as the file. In `config/index.md`, `./sync.sh` writes the Description of each skill, agent and plugin row from its frontmatter (`plugin.json` for a plugin): change the description there, not in the row. Scripts in `config/home/bin/` are the exception: their index is `config/home/bin/index.md`.
- **Sources.** `own` means written here. A `repos/` source is a vendored copy at a recorded commit: refresh it by copying from the clone; if you edit it, change its source to `own (from <repo>)`. Upstream licenses: [`THIRD_PARTY_LICENSES.md`](THIRD_PARTY_LICENSES.md); a new upstream adds its notice there.
- **Packages** (`config/skills/<pkg>/`) install flat with no prefix and refer to their sibling skills by name. Move a package as one unit, or the name references break.
- **Skills:** keep the frontmatter `description` short but keep its trigger keywords. Behavior that should always apply belongs in `config/rules/`, not in a skill.
- **Links:** inside installable files, refer to another skill by its name ("the `py-rules` skill"), never by a repo path. A relative path breaks once the file is read through `~/.claude/`.
- **Not managed here:** marketplace plugins (managed in Claude Code) and `~/.claude/skills/synced/` (claude.ai account skills).
