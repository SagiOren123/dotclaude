# Tooling Setup

Correctness should not depend on model recall. The `rust-rules` skill describes the lints in prose. `cargo fmt` and `cargo clippy` enforce them mechanically, using the crate's own `[lints]` table.

## Install

```bash
# Either rustup:
rustup component add rustfmt clippy
# or the Arch package, which ships cargo, clippy, rustfmt. It conflicts with rustup: a human makes this swap.
sudo pacman -S rust
# Both need jq for the hook:
sudo pacman -S jq
```

## The Claude Code hook

`~/.claude/hooks/lint-edit` fires whenever Claude writes or edits a file. For a `.rs` file it finds the nearest `Cargo.toml` above it, then runs `cargo fmt --check` and `cargo clippy --all-targets -- -D warnings` on that crate. On findings, it writes them to stderr and exits 2, which feeds them back to Claude.

It is wired globally in `~/.claude/settings.json`; `lint-edit --help` prints the entry, and `sync.sh` warns when it is missing.

Things to know:

- It checks the whole crate, not just the edited file. On a large workspace a run takes seconds, hence the 120 s timeout.
- Lints come from the crate. A crate without a `[lints]` table gets clippy's defaults only.

Test it without wiring anything, from the root of a crate:

```bash
printf '{"tool_input":{"file_path":"%s"}}' "$PWD/src/main.rs" | ~/.claude/hooks/lint-edit
echo "exit=$?"
```

`lint-edit --help` lists the exit codes.
