# dotclaude

My Claude Code setup: the skills, rules, agents, hooks and local plugins I use. Everything lives in this repo and is symlinked into `~/.claude`.

```bash
./sync.sh --adopt   # first run on a machine: link config/ into ~/.claude, backing up old copies
./sync.sh           # after any change
```

## Install and uninstall

What is installed is decided by folder:

- `config/` is installed. Browse it in [`config/index.md`](config/index.md).
- `archive/` is kept but never installed. Browse it in [`archive/index.md`](archive/index.md).

To install something, move it from `archive/` to the same path under `config/`, then run `./sync.sh`. To uninstall it, move it back and run `./sync.sh` again. A language package such as the archived `java-engineering` moves as one folder.

```bash
mv archive/skills/java-engineering config/skills/   # install the Java package
./sync.sh
```

`./sync.sh -n` shows what would change without changing anything. `./sync.sh --help` lists every option.

## What sync.sh does not do

- It never touches files in `~/.claude` that it didn't link. Tools installed by their own setup guides (codegraph, graphify, archify) and Claude Code's own `skills/synced/` stay as they are.
- It doesn't manage marketplace plugins such as hookify; enable and disable those in Claude Code.
- It doesn't wire hooks into `~/.claude/settings.json`. It links the hook scripts; adding them to `settings.json` is manual.
- It doesn't update vendored skills. To refresh one, copy it again from its clone in `repos/` (see [`REPOS.md`](REPOS.md)).

## Layout

| Path | Contents |
|---|---|
| `config/` | Installed skills, rules, agents, hooks, `CLAUDE.md`, statusline and local plugins |
| `archive/` | The same layout, never installed |
| `sync.sh` | The installer |
| `repos/` | Gitignored upstream clones that vendored items come from |

Working conventions for agents in this repo are in [`CLAUDE.md`](CLAUDE.md).
