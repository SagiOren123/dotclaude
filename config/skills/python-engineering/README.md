# python-engineering

Python Engineering. Python on uv/ruff/mypy --strict: typing, data modeling, idioms, testing, tooling, reference lookup.

**Installed.** It lives in `config/`, so `./sync.sh` links each skill into `~/.claude/skills/`. The skills install flat, with no prefix:

| Skill | Run as |
|---|---|
| `py-data-modeling` | `/py-data-modeling` |
| `py-idioms` | `/py-idioms` |
| `py-reference` | `/py-reference` |
| `py-rules` | `/py-rules` |
| `py-testing` | `/py-testing` |
| `py-tooling` | `/py-tooling` |
| `py-typing` | `/py-typing` |

The package's non-negotiables live in the `py-rules` skill; every other skill tells the agent to load it first. The skills refer to each other by name, so the package moves as one unit. To uninstall, move the whole folder and re-sync:

```bash
mv config/skills/python-engineering archive/skills/ && ./sync.sh
```

Also move its rows in `config/index.md` and `archive/index.md` in the same change.
