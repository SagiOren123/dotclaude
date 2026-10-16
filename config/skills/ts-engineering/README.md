# ts-engineering

TypeScript Engineering. Strict TypeScript 7: non-negotiables, a Gate, templates, and references for types, generics and derived types, annotations vs assertions, tsconfig, testing, and the standards.

**Installed.** It lives in `config/`, so `./sync.sh` links its one skill into `~/.claude/skills/`:

| Skill | Run as |
|---|---|
| `ts-rules` | `/ts-rules` |

`ts-rules` holds the non-negotiables and the Gate, and routes to the rest of its folder: `references/` (with `standards/`) and `templates/`. To uninstall, move the whole folder and re-sync:

```bash
mv config/skills/ts-engineering archive/skills/ && ./sync.sh
```

Also move its row in `config/index.md` and `archive/index.md` in the same change.

The package is deliberately one skill: it had seven, and none of them saw use. Add a skill only after `/retro` shows a repeated TypeScript failure the rules skill can't hold.
