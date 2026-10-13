# What popular Rust repos actually configure

Read from config files (not built) in 11 repos, shallow clones dated 2026-10-13: ripgrep@3fce3b5, fd@14dcd92, uv@59e5912, ruff@350c634, bun@f66ed6fa, serde@6693a89, clap@ccc89b8, rustls@8fa0dc5, helix@ba40e54, deno@a18ce337, polars@cd2e67a. Use this to back a rule with precedent, or to pick a setting the rules leave open.

## Shared by most

| Convention | Repos | Example |
|---|---|---|
| `edition = "2024"` | 9/11 (serde, helix still 2021) | uv `Cargo.toml:11` |
| `rust-version` declared | ripgrep, fd, uv, ruff, serde, clap, rustls, helix | apps pinned to a toolchain (bun, deno, polars) skip it |
| Lints in `[workspace.lints]`, not crate attributes | uv, ruff, bun, clap, rustls, polars | uv `Cargo.toml:431-451` |
| `pedantic` at warn with a lower `priority` plus an allow-list | uv, ruff; serde via CI `-Dclippy::pedantic` | uv `Cargo.toml:436` |
| `dbg_macro` and `print_stdout`/`print_stderr` lints | uv, ruff, clap, deno, polars | clap `src/lib.rs:87` |
| `unreachable_pub` | uv, ruff, clap, rustls, bun | ruff `Cargo.toml:268` |
| `clippy.toml` `disallowed-methods` / `disallowed-types` to route through house wrappers | ruff, bun, clap, rustls, deno, polars | clap `.clippy.toml` |
| `allow-unwrap-in-tests`, `allow-expect-in-tests` | clap | clap `.clippy.toml:1-4` |
| CI `cargo fmt --all --check` | 10/11 (not serde) | |
| Clippy warnings fail CI | 10/11 (ripgrep has no clippy step) | |
| `--locked` in CI | fd, uv, ruff, serde, clap, rustls, polars | |
| `RUSTDOCFLAGS=-D warnings` docs gate | ripgrep, serde, rustls, helix, ruff | |
| `cargo deny check`, unknown registries and git sources denied | uv, ruff, clap, rustls, polars | |
| Release: `lto` on | fd, uv, ruff, clap, helix, deno, polars | fd `Cargo.toml:89-92` |
| Release: `codegen-units = 1` | fd, uv, bun, clap, deno | |
| Release: `panic = "abort"` | uv, bun, clap, deno | uv `Cargo.toml:483` |
| Global allocator only in binaries: jemalloc (Unix), mimalloc (Windows) | ripgrep (musl), fd, uv, ruff, polars; no library sets one | |

## Errors in practice

- `thiserror`: uv, ruff, bun, helix, deno, polars. `anyhow`: ripgrep, fd, uv, ruff, helix, deno.
- Core public libraries (serde, clap, rustls, polars, ripgrep's library crates) hand-write their error types.
- uv, ruff, and helix use `anyhow` in *internal* library crates. The working split is public API vs application code, not lib vs bin.

## Tests in practice

- Snapshots: `insta` (uv, ruff, deno), `snapbox`/`trycmd` (clap, ruff).
- Property: `proptest` (deno, polars), `quickcheck` (ruff, helix).
- Fuzzing with `libfuzzer-sys`: ripgrep, ruff, rustls, deno. Compile-fail tests with `trybuild`: serde, clap, deno, polars.
- Benchmarks with criterion or divan: uv, ruff, bun, clap, rustls, helix, deno.
- `cargo nextest` is used only by uv and ruff, which have very large suites. Miri runs only in serde, bun, and polars.

## Outliers worth knowing

- serde denies `clippy::question_mark_used`, which bans `?`, for compile-time and MSRV reasons (`serde/src/lib.rs:157`). This is a niche choice, not a model.
- rustls forbids `unused_must_use` and warns on `exhaustive_enums` / `exhaustive_structs`, pushing public types toward `#[non_exhaustive]` (`rustls/src/lib.rs:304-305`).
- ruff keeps `codegen-units = 16` overall and sets 1 only for hot crates (`Cargo.toml:326-338`).
- bun and polars pin nightly. bun's Rust port moves fast, so its lines go stale quickly.
