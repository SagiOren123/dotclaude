# cli-engineering

Shell / CLI Engineering. Shell scripts and CLI tools: authoring, review, testing, docs, and a standards reference.

**Installed.** It lives in `config/`, so `./sync.sh` links each skill into `~/.claude/skills/`. The skills install flat, with no prefix:

| Skill | Run as |
|---|---|
| `shell-cli-authoring` | `/shell-cli-authoring` |
| `shell-cli-docs` | `/shell-cli-docs` |
| `shell-cli-reference` | `/shell-cli-reference` |
| `shell-rules` | `/shell-rules` |
| `shell-script-review` | `/shell-script-review` |
| `shell-testing` | `/shell-testing` |

The package's non-negotiables live in the `shell-rules` skill; every other skill tells the agent to load it first. The skills refer to each other by name, so the package moves as one unit. To uninstall, move the whole folder and re-sync:

```bash
mv config/skills/cli-engineering archive/skills/ && ./sync.sh
```

Also move its rows in `config/index.md` and `archive/index.md` in the same change.

`tooling/` holds an opt-in shellcheck/shfmt hook and a pre-commit config. `sync.sh` does not install them; see [tooling/setup.md](tooling/setup.md).
