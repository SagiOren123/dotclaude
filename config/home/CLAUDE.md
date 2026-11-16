# Environment

- Arch Linux, 64-bit.
- Shell is **fish** — env vars go in `~/.config/fish/config.fish`, not `.bashrc`/`.profile`.

# CLI tools

- Prefer `rg` over `grep`, `fd` over `find`, `sd` over `sed`.
- Use `ast-grep` for code-aware search and rewrites, `hyperfine` to benchmark, `scc` for line counts.
- Use `jq` / `yq` for JSON / YAML, not grep, sed, or a Python one-off.
- Also installed: `gron` `jc` `mlr` `duckdb` `rga` `hurl` `htmlq` `lychee` `actionlint` `sponge` `strace` `lsof` `hexyl`.
  When to use each: `~/.claude/cli-tools.md` — read it before reaching for awk or regex on structured data.
- `~/.claude/bin/` scripts for batched text edits and Markdown tables: see `~/.claude/bin/index.md`.
- Prefer non-interactive, machine-readable output.
- Files over ~20KB: locate with `rg -n` first, then Read only that range (`offset`/`limit`).
