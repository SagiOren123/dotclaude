# Local plugins

Plugins here are served by the local `dotclaude` marketplace. Its manifest is [`.claude-plugin/marketplace.json`](../../.claude-plugin/marketplace.json) at the repo root, registered from this checkout (`"source": "directory"` in `~/.claude/settings.json`), and never published.

| Plugin | Run as | Instructions |
|---|---|---|
| `prompt` | `/prompt:<name> [input]` | [prompt/README.md](prompt/README.md) |

Use a plugin only when you want the `<plugin>:` namespace. Everything else in `config/` is installed flat by `./sync.sh`.

## How sync.sh handles them

Claude Code runs a plugin from a **cached copy** (`~/.claude/plugins/cache/dotclaude/<plugin>/`), and `claude plugin update` ignores edits unless the version changes. So on every run `./sync.sh`:
- adds the `dotclaude` marketplace if it isn't registered;
- uninstalls and reinstalls each `config/plugins/<name>/` that has a `.claude-plugin/plugin.json`.

After editing a plugin, run `./sync.sh`, then start a new session or `/reload-plugins`. Marketplace plugins such as hookify are managed in Claude Code, not here.

## Add a plugin

1. Create `config/plugins/<name>/.claude-plugin/plugin.json` with `name`, `description`, `version` and `author`, and put its skills under `config/plugins/<name>/skills/<skill>/SKILL.md`.
2. Add an entry to the root `marketplace.json`, with `"source": "./config/plugins/<name>"`. The entry `name` must equal the `plugin.json` `name`.
3. Validate with `claude plugin validate ./`, then run `claude plugin marketplace update dotclaude` and `./sync.sh`.
4. Add a row to `config/index.md`.

## Remove a plugin

1. Run `claude plugin uninstall <name>@dotclaude`. `sync.sh` doesn't uninstall plugins.
2. Delete its entry from `marketplace.json`, and move the folder to `archive/plugins/` along with its index row.

## Marketplace commands

Run these from the repo root.

| Goal | Command |
|---|---|
| Validate | `claude plugin validate ./` |
| Status | `claude plugin list` |
| Register on a new machine | `claude plugin marketplace add ./` (a bare `.` is rejected) |
| Remove the marketplace and its plugins | `claude plugin marketplace remove dotclaude` |
