# dotclaude

My Claude Code setup, kept as code. The folder a tool sits in decides whether it is installed: everything under `config/` is symlinked into `~/.claude` by `./sync.sh`, and deleting a file from `config/` uninstalls it on the next run. Git history is the archive.

## What's inside

The full list, with the source and upstream commit of every vendored tool, is [`config/index.md`](config/index.md). The parts worth a look:

| Type | Where | Examples |
|---|---|---|
| Rules | [`config/rules/`](config/rules) | Loaded into every session. `evidence` (no "done" without a check you ran), `pushback` (object before acting), `engineering-discipline` (when to stop and ask, one goal per change) |
| Skills | [`config/skills/`](config/skills) | Language rules (`py-rules`, `rust-rules`, `shell-rules`, `ts-rules`), `verify`, `review`, `tdd`, `diagnosing-bugs`, and the work pipeline below |
| Agents | [`config/agents/`](config/agents) | `minimalist` (smallest change that does the job), `sniff-detective` (waste in a diff), `onboarding-audit` (can a stranger build this repo from its docs?) |
| Hooks | [`config/hooks/`](config/hooks) | `lint-edit` runs shellcheck and shfmt, ruff, or clippy on every file Claude edits and sends the findings back to it; `skill-telemetry.sh` logs which skills fire |
| Scripts | [`config/home/bin/`](config/home/bin) | `commit-check` lints a commit message; `mdtable` adds a row or a cell to a Markdown table |
| Plugins | [`config/plugins/`](config/plugins) | Language servers for Bash and Python |

The work pipeline chains skills from idea to merged change: `spec` writes an approved spec and plan, `build` works through the plan task by task, and `ship-check` checks the finished branch before it ships. Its map is [`docs/flow.md`](docs/flow.md).

Most tools are written here. The rest are copied from other projects at a recorded commit, and some of those copies were then edited. The Source column of the index says which.

## Install

You need `jq` and `yq`. Reinstalling the local plugins also needs the `claude` CLI. The `lint-edit` hook also needs `shellcheck` and `shfmt`.

```bash
./sync.sh --adopt   # first run on a machine: link config/ into ~/.claude, backing up what was there
./sync.sh           # after any change
./sync.sh -n        # show what would change, change nothing
```

`./sync.sh --help` lists every option.

## What sync.sh leaves alone

- Files in `~/.claude` that it did not link, and links that point into another repo.
- Marketplace plugins. Enable and disable those in Claude Code.
- Hook wiring. It links the hook scripts and your own `config/home/settings.json` if present (gitignored). You add each hook to `settings.json` by hand, and every run warns when the two disagree.
- Vendored tools. To refresh one, copy it again from its clone in `repos/` ([`REPOS.md`](REPOS.md) lists them).

## Layout

| Path | Contents |
|---|---|
| `config/` | Everything installed: skills, rules, agents, hooks, scripts, plugins, and the global `CLAUDE.md` and statusline |
| `sync.sh` | The installer |
| `tests/` | Tests for `sync.sh` and the `lint-edit` hook |
| `docs/` | The work pipeline's flow map and its checks |
| `repos/` | Gitignored upstream clones that vendored tools come from |

[`CLAUDE.md`](CLAUDE.md) holds the conventions for agents working in this repo.

## Tests

```bash
bats -r tests config docs   # needs bats-core 1.5+ and sd
```

## License

MIT, see [`LICENSE`](LICENSE). Parts adapted from other projects keep their own licenses: [`THIRD_PARTY_LICENSES.md`](THIRD_PARTY_LICENSES.md).
