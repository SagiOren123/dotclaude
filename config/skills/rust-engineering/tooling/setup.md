# Tooling Setup

Correctness should not depend on model recall. The `rust-rules` skill describes the lints in prose. `cargo fmt` and `cargo clippy` enforce them mechanically, using the crate's own `[lints]` table.

## Install

```bash
# Either rustup:
rustup component add rustfmt clippy
# or the Arch package, which ships cargo, clippy, rustfmt (it conflicts with rustup):
sudo pacman -S rust
# Both need jq for the hook:
sudo pacman -S jq
```

## The Claude Code hook

`hooks/clippy-hook` fires whenever Claude writes or edits a `.rs` file. It finds the nearest `Cargo.toml` above the file, then runs `cargo fmt --check` and `cargo clippy --all-targets -- -D warnings` on that crate. On findings, it writes them to stderr and exits 2, which feeds them back to Claude.

`sync.sh` does not wire it. To enable it, copy the `hooks` block from `hooks/settings.json` into `.claude/settings.json` (project) or `~/.claude/settings.json` (global); its path already points at this repo.

Things to know:

- It checks the whole crate, not just the edited file. On a large workspace a run takes seconds, hence the 120 s timeout. Wire it per project rather than globally if that is too slow.
- Claude Code passes tool input as JSON on stdin; the hook reads `.tool_input.file_path` with `jq`.
- Lints come from the crate. A crate without a `[lints]` table gets clippy's defaults only.

Test it without wiring anything, from the root of a crate:

```bash
hook=~/gitClones/dotclaude/config/skills/rust-engineering/tooling/hooks/clippy-hook
printf '{"tool_input":{"file_path":"%s"}}' "$PWD/src/main.rs" | "$hook"
echo "exit=$?"    # 0 = clean or not Rust, 2 = findings on stderr, 65/69 = bad JSON / no jq
```

`clippy-hook --help` lists the exit codes.
