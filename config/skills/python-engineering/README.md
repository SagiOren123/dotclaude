# python-engineering

Python Engineering. Python on uv/ruff/mypy --strict: non-negotiables, a Gate, templates, and references for typing, data modeling, idioms, testing, tooling, and the standards.

**Installed.** It lives in `config/`, so `./sync.sh` links its one skill into `~/.claude/skills/`:

| Skill | Run as |
|---|---|
| `py-rules` | `/py-rules` |

`py-rules` holds the non-negotiables and the Gate, and routes to the rest of its folder: `references/` (with `standards/`) and `templates/`. To uninstall, move the whole folder and re-sync:

```bash
mv config/skills/python-engineering archive/skills/ && ./sync.sh
```

Also move its row in `config/index.md` and `archive/index.md` in the same change.

The package is deliberately one skill: it had seven, and only the rules skill saw regular use. Add a skill only after `/retro` shows a repeated Python failure the rules skill can't hold.
