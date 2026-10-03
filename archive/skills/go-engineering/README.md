# go-engineering

Go Engineering. Idiomatic Go: errors, concurrency, testing, tooling, and an authoritative reference lookup.

**Not installed.** It lives in `archive/`, which `./sync.sh` ignores. The skills install flat, with no prefix:

| Skill | Run as |
|---|---|
| `go-concurrency` | `/go-concurrency` |
| `go-errors` | `/go-errors` |
| `go-idioms` | `/go-idioms` |
| `go-reference` | `/go-reference` |
| `go-rules` | `/go-rules` |
| `go-testing` | `/go-testing` |
| `go-tooling` | `/go-tooling` |

The package's non-negotiables live in the `go-rules` skill; every other skill tells the agent to load it first. The skills refer to each other by name, so the package moves as one unit. To install, move the whole folder and re-sync:

```bash
mv archive/skills/go-engineering config/skills/ && ./sync.sh
```

Also move its rows in `config/index.md` and `archive/index.md` in the same change.
