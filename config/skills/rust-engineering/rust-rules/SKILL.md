---
name: rust-rules
description: "Non-negotiables for any Rust code: edition 2024, Cargo.toml lints, errors, types, tests, unsafe, and performance work (profiling, type size, allocations, binary size) when it is slow, uses too much memory, or a hot path needs work. Load before writing, changing, fixing, reviewing, or optimizing it, including a snippet in a chat answer."
---

# Rust Engineering

Non-negotiables for any Rust code. These are defaults, not overrides: where the project's own config, its CLAUDE.md, or the user says otherwise, follow them and name the rule you are departing from.

**Scope:** the language, std, and cargo toolchain, for CLIs and small libraries. Async runtimes and frameworks are out.

## Baseline

- **Edition 2024**, stable toolchain, `rust-version` declared in `[package]`. Write 2024 code: `let` chains instead of nested `if let`, `LazyLock`/`OnceLock` from std for lazy globals, `use<..>` to narrow RPIT captures. The edition changes that alter code you write: [references/edition-2024.md](references/edition-2024.md).
- **Lints live in `Cargo.toml`** (`[lints]`, or `[workspace.lints]` + `lints.workspace = true` per member), never in `#![deny(warnings)]` source attributes. Start from [templates/Cargo.toml](templates/Cargo.toml) and [templates/clippy.toml](templates/clippy.toml):
  - `clippy::pedantic` at warn with `priority = -1`, so single-lint overrides win.
  - `unwrap_used` and `expect_used` at deny; both are `restriction` lints, off by default. `clippy.toml` re-allows them in tests.
  - `unsafe_code = "deny"`.
- **Commit `Cargo.lock`** for every crate, libraries included.

## Gate

A change is done when all three pass:

```bash
cargo fmt --all --check
cargo clippy --workspace --all-targets --locked -- -D warnings
cargo test --workspace --locked
```

`-D warnings` belongs on the command line, so a new toolchain lint fails your CI, not your users' builds. If the project runs `cargo nextest`, add `cargo test --doc`: nextest runs no doctests.

## Errors

- **Public library API:** a typed error enum (`thiserror`, or hand-written), `#[non_exhaustive]`, implementing `std::error::Error` and `Send + Sync + 'static`. `Display` messages lowercase, no trailing period.
- **Application code** (binaries and their internal crates): `anyhow::Result`, with `.context()` / `.with_context(|| …)` on every `?` that crosses I/O or parsing, so the message names what failed.
- `?` for propagation; `map_err` for a one-off conversion.
- Panics are for bugs only. In non-test code, handle the `None`/`Err` or return it; `.get()` instead of indexing on untrusted input.
- Every public fallible fn documents `# Errors`; every public fn that can panic documents `# Panics`. Doc examples use `?`.

## Types and ownership

- **Parse, don't validate:** convert raw input once at the boundary (`FromStr` / `TryFrom`) into a newtype with a private field and getter methods. Keep `DerefMut` off it.
- Enums instead of `bool` or `Option` flags as meaningful arguments (`Mode::Overwrite`).
- A closed set of variants is an `enum` matched exhaustively; generics for one type per call site; `dyn Trait` only for an open, heterogeneous set.
- Borrow in parameters (`&str`, `&[T]`, `impl AsRef<Path>`); return owned. Clone only where ownership genuinely forks.
- Iterators over index loops.
- Implement `From` / `TryFrom`; `Into` appears only as a bound.
- Trait bounds go on `impl` blocks, not on struct or enum definitions.
- Derive the common traits where sound (`Debug`, `Clone`, `PartialEq`, `Eq`, `Hash`, `Default`). `Copy` only for plain data; hand-write `Debug` to redact any field holding a secret.
- `#[must_use]` on results that are a bug to ignore (validators, builders, guards).
- Naming: `as_` cheap borrow, `to_` costly copy, `into_` consuming; getters are `name()`, not `get_name()`.

## Tests

- Unit tests in `#[cfg(test)] mod tests` beside the code; integration tests in `tests/` against the public API; doctests for public examples.
- Helpers in `tests/` return `Result`, and tests that call them return `Result` and use `?`: `allow-unwrap-in-tests` covers `#[test]` fns and `#[cfg(test)]` modules, not helpers in `tests/`, so an `unwrap` there fails the gate.
- `proptest` for invariants of parsers and conversions; `insta` (or `snapbox`/`trycmd`) for CLI output.
- The test seam is a trait you inject (`trait Clock`) with a fake implementation; production code carries no `cfg(test)` branches.
- Edition 2024 makes `std::env::set_var` `unsafe`: pass config in rather than mutating the environment in tests.

## Unsafe

Denied by default. If FFI makes it unavoidable, `#[allow(unsafe_code)]` on that one module (a crate-level `forbid` would reject this), and give each `unsafe` block a `// SAFETY:` comment and each `unsafe fn` a `# Safety` doc section; turn on `clippy::undocumented_unsafe_blocks`.

## Performance

Measure before and after every performance change, in a release build, on the workload the user cares about; keep a change only if the gain beats the noise. A win measured in another codebase is a hypothesis here. The loop, the levers, and the cases they rest on: [references/performance.md](references/performance.md).

## Where things live

| Task | Read |
|---|---|
| How ripgrep, uv, ruff, clap, … set lints, profiles, CI | [references/real-world-configs.md](references/real-world-configs.md) |
| Edition 2024 changes that affect written code | [references/edition-2024.md](references/edition-2024.md) |
| Look up std, the Book, the Reference, a clippy lint | [references/sources.md](references/sources.md) |
| Make it faster or smaller: the measure-change-remeasure loop and the levers | [references/performance.md](references/performance.md) |
| Profilers, benchmark harnesses, release-profile settings, PGO, allocators | [references/perf-techniques.md](references/perf-techniques.md) |
| Measured cases (Cloudflare, rustc, Android, Oxc, …) to cite for a lever | [references/perf-case-studies.md](references/perf-case-studies.md) |
