# react-engineering

React Engineering. React components, hooks, forms, state and data fetching, and performance.

**Not installed.** It lives in `archive/`, which `./sync.sh` ignores. The skills install flat, with no prefix:

| Skill | Run as |
|---|---|
| `react-components` | `/react-components` |
| `react-forms` | `/react-forms` |
| `react-hooks` | `/react-hooks` |
| `react-performance` | `/react-performance` |
| `react-rules` | `/react-rules` |
| `react-state-and-data` | `/react-state-and-data` |

The package's non-negotiables live in the `react-rules` skill; every other skill tells the agent to load it first. The skills refer to each other by name, so the package moves as one unit. To install, move the whole folder and re-sync:

```bash
mv archive/skills/react-engineering config/skills/ && ./sync.sh
```

Also move its rows in `config/index.md` and `archive/index.md` in the same change.
