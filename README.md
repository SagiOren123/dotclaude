# dotclaude

My Claude Code setup: the skills, rules, agents, hooks and local plugins I use. Everything lives in this repo and is symlinked into `~/.claude`.

```bash
./sync.sh --adopt   # first run on a machine: link config/ into ~/.claude, backing up old copies
./sync.sh           # after any change
```

## Install and uninstall

Everything in `config/` is installed. Browse it in [`config/index.md`](config/index.md).

To uninstall a tool, delete it and its `index.md` row, then run `./sync.sh`. Git history keeps it.

To restore an archived tool, find the commit that deleted it and restore from that commit's parent:

```bash
git log --oneline --diff-filter=D -- '*/java-engineering/*'   # find the deleting commit
git restore --source=<hash>^ -- archive/skills/java-engineering
mv archive/skills/java-engineering config/skills/   # if it was under archive/
./sync.sh
```

The tag `archive-final` marks the last tree with the old `archive/` folder; `git show archive-final:archive/index.md` lists what it held.

`./sync.sh -n` shows what would change without changing anything. `./sync.sh --help` lists every option.

## What sync.sh does not do

- It never touches files in `~/.claude` that it didn't link.
- It doesn't manage marketplace plugins such as hookify; enable and disable those in Claude Code.
- It doesn't wire hooks. It links the hook scripts, and your own `config/home/settings.json` if present (gitignored); add a hook to `settings.json` by hand. Each run warns when a script in `config/hooks/` and the hooks in `settings.json` disagree.
- It doesn't update vendored skills. To refresh one, copy it again from its clone in `repos/` (see [`REPOS.md`](REPOS.md)).

## Layout

| Path | Contents |
|---|---|
| `config/` | Installed skills, rules, agents, hooks, `CLAUDE.md`, statusline and local plugins |
| `sync.sh` | The installer |
| `repos/` | Gitignored upstream clones that vendored items come from |

Working conventions for agents in this repo are in [`CLAUDE.md`](CLAUDE.md).

## License

MIT: see [`LICENSE`](LICENSE). Parts adapted from other projects keep their own licenses: [`THIRD_PARTY_LICENSES.md`](THIRD_PARTY_LICENSES.md).
