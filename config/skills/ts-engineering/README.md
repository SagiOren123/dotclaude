# ts-engineering

TypeScript Engineering. Strict TypeScript: types, generics and transforms, annotations vs assertions, tsconfig, testing, reference lookup.

**Installed.** It lives in `config/`, so `./sync.sh` links each skill into `~/.claude/skills/`. The skills install flat, with no prefix:

| Skill | Run as |
|---|---|
| `ts-annotations-and-assertions` | `/ts-annotations-and-assertions` |
| `ts-config` | `/ts-config` |
| `ts-generics-and-transforms` | `/ts-generics-and-transforms` |
| `ts-reference` | `/ts-reference` |
| `ts-rules` | `/ts-rules` |
| `ts-testing` | `/ts-testing` |
| `ts-types` | `/ts-types` |

The package's non-negotiables live in the `ts-rules` skill; every other skill tells the agent to load it first. The skills refer to each other by name, so the package moves as one unit. To uninstall, move the whole folder and re-sync:

```bash
mv config/skills/ts-engineering archive/skills/ && ./sync.sh
```

Also move its rows in `config/index.md` and `archive/index.md` in the same change.
