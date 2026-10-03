# java-engineering

Java Engineering. Modern Java: API design, collections and streams, concurrency, errors and nullability, idioms.

**Not installed.** It lives in `archive/`, which `./sync.sh` ignores. The skills install flat, with no prefix:

| Skill | Run as |
|---|---|
| `java-api-design` | `/java-api-design` |
| `java-collections-streams` | `/java-collections-streams` |
| `java-concurrency` | `/java-concurrency` |
| `java-errors-nullability` | `/java-errors-nullability` |
| `java-modern-idioms` | `/java-modern-idioms` |
| `java-rules` | `/java-rules` |

The package's non-negotiables live in the `java-rules` skill; every other skill tells the agent to load it first. The skills refer to each other by name, so the package moves as one unit. To install, move the whole folder and re-sync:

```bash
mv archive/skills/java-engineering config/skills/ && ./sync.sh
```

Also move its rows in `config/index.md` and `archive/index.md` in the same change.
