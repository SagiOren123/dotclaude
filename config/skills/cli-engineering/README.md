# cli-engineering

Shell / CLI Engineering. Bash scripts and CLI tools: non-negotiables, templates, a tested `lib/`, and references for review, testing, docs, and the standards.

**Installed.** It lives in `config/`, so `./sync.sh` links its one skill into `~/.claude/skills/`:

| Skill | Run as |
|---|---|
| `shell-rules` | `/shell-rules` |

`shell-rules` holds the non-negotiables and the Gate, and routes to the rest of its folder: `references/` (with `standards/`), `templates/`, `examples/`, `lib/`, and `tests/lib.bats`. To uninstall, move the whole folder and re-sync:

```bash
mv config/skills/cli-engineering archive/skills/ && ./sync.sh
```

Also move its row in `config/index.md` and `archive/index.md` in the same change.

The package is deliberately one skill: it had six, and only the rules skill saw regular use. Add a skill only after `/retro` shows a repeated shell failure the rules skill can't hold.

`tooling/` holds an opt-in shellcheck/shfmt hook with its tests, and a pre-commit config. `sync.sh` does not install them; see [tooling/setup.md](tooling/setup.md).
