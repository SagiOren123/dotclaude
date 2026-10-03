# spring-engineering

Spring Boot Engineering. Spring Boot: DI and config, REST APIs, Data JPA, security, and testing.

**Not installed.** It lives in `archive/`, which `./sync.sh` ignores. The skills install flat, with no prefix:

| Skill | Run as |
|---|---|
| `spring-data-jpa` | `/spring-data-jpa` |
| `spring-di-config` | `/spring-di-config` |
| `spring-rest-api` | `/spring-rest-api` |
| `spring-rules` | `/spring-rules` |
| `spring-security` | `/spring-security` |
| `spring-testing` | `/spring-testing` |

The package's non-negotiables live in the `spring-rules` skill; every other skill tells the agent to load it first. The skills refer to each other by name, so the package moves as one unit. To install, move the whole folder and re-sync:

```bash
mv archive/skills/spring-engineering config/skills/ && ./sync.sh
```

Also move its rows in `config/index.md` and `archive/index.md` in the same change.

Attribution for adapted material is in [NOTICE](NOTICE).
