# css-engineering

CSS Engineering. CSS architecture, design tokens, layout, interaction states, and rendering performance.

**Not installed.** It lives in `archive/`, which `./sync.sh` ignores. The skills install flat, with no prefix:

| Skill | Run as |
|---|---|
| `css-architecture` | `/css-architecture` |
| `css-design-tokens` | `/css-design-tokens` |
| `css-interaction` | `/css-interaction` |
| `css-layout` | `/css-layout` |
| `css-performance` | `/css-performance` |
| `css-rules` | `/css-rules` |

The package's non-negotiables live in the `css-rules` skill; every other skill tells the agent to load it first. The skills refer to each other by name, so the package moves as one unit. To install, move the whole folder and re-sync:

```bash
mv archive/skills/css-engineering config/skills/ && ./sync.sh
```

Also move its rows in `config/index.md` and `archive/index.md` in the same change.
