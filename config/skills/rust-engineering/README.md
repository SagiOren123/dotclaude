# rust-engineering

Rust Engineering. Rust 2024 for CLIs and small libraries: non-negotiables, a Gate, a lint/profile template, and evidence-backed performance work.

**Installed.** It lives in `config/`, so `./sync.sh` links its one skill into `~/.claude/skills/`:

| Skill | Run as |
|---|---|
| `rust-rules` | `/rust-rules` |

`rust-rules` holds the non-negotiables and the Gate, and routes to the rest of its folder: `references/` (edition 2024, unsafe and FFI, real-world configs, sources, and performance) and `templates/`. To uninstall, move the whole folder and re-sync:

```bash
mv config/skills/rust-engineering archive/skills/ && ./sync.sh
```

Also move its row in `config/index.md` and `archive/index.md` in the same change.

The package is deliberately one skill: it had two, and `rust-performance` saw no use outside its own trials. Add a skill only after `/retro` shows a repeated Rust failure the rules skill can't hold.

`tooling/` holds an opt-in fmt + clippy hook. `sync.sh` does not install it; see [tooling/setup.md](tooling/setup.md).
