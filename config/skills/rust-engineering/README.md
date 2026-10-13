# rust-engineering

Rust Engineering. Rust 2024 for CLIs and small libraries: non-negotiables, a lint/profile template, and evidence-backed performance work.

**Installed.** It lives in `config/`, so `./sync.sh` links each skill into `~/.claude/skills/`. The skills install flat, with no prefix:

| Skill | Run as |
|---|---|
| `rust-performance` | `/rust-performance` |
| `rust-rules` | `/rust-rules` |

The package's non-negotiables live in the `rust-rules` skill; `rust-performance` tells the agent to load it first. The skills refer to each other by name, so the package moves as one unit. To uninstall, move the whole folder and re-sync:

```bash
mv config/skills/rust-engineering archive/skills/ && ./sync.sh
```

Also move its rows in `config/index.md` and `archive/index.md` in the same change.

The package is deliberately small: in the sibling packages only the rules skill sees regular use. Add a skill only after `/retro` shows a repeated Rust failure the rules skill can't hold.

`tooling/` holds an opt-in fmt + clippy hook. `sync.sh` does not install it; see [tooling/setup.md](tooling/setup.md).
