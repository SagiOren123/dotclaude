---
name: rust-rules
description: "Non-negotiables for any Rust code: edition 2024, Cargo.toml lints, errors, types, tests, unsafe and FFI, CLI binaries, and performance work (profiling, type size, allocations, binary size) when it is slow, uses too much memory, or a hot path needs work. Load before writing, changing, fixing, reviewing, or optimizing it, including a snippet in a chat answer."
---

# Rust Engineering

Non-negotiables for any Rust code. These are defaults, not overrides: where the project's own config, its CLAUDE.md, or the user says otherwise, follow them and name the rule you are departing from.

**Scope:** the language, std, and cargo toolchain, for CLIs and small libraries. Async runtimes and frameworks are out.

## Baseline

- **Edition 2024**, stable toolchain, `rust-version` declared in `[package]`. Write 2024 code: `let` chains, `LazyLock`/`OnceLock` from std for lazy globals, `use<..>` to narrow RPIT captures, `cfg_select!` for cfg dispatch (1.95+). The edition changes that alter code you write: [references/edition-2024.md](references/edition-2024.md).
- **Lints live in `Cargo.toml`** (`[lints]`, or `[workspace.lints]` + `lints.workspace = true` per member), never in `#![deny(warnings)]` source attributes. Start from [templates/Cargo.toml](templates/Cargo.toml) and [templates/clippy.toml](templates/clippy.toml):
  - `clippy::pedantic` at warn with `priority = -1`, so single-lint overrides win.
  - `unwrap_used` and `expect_used` at deny; both are `restriction` lints, off by default. `clippy.toml` re-allows them in tests.
  - `unsafe_code = "deny"`.
  - `allow_attributes = "warn"`: suppress a lint locally with `#[expect(lint, reason = "…")]`, which warns once the lint stops firing, so a stale suppression surfaces.
- **Commit `Cargo.lock`** for every crate, libraries included.

## Gate

A change is done when all of these pass:

```bash
cargo fmt --all --check
cargo clippy --workspace --all-targets --locked -- -D warnings
cargo test --workspace --locked
RUSTDOCFLAGS="-D warnings" cargo doc --workspace --no-deps --locked   # crates with public docs
```

`-D warnings` belongs on the command line, so a new toolchain lint fails your CI, not your users' builds. Rustdoc lints (broken intra-doc links, malformed doctest attributes) fire only under `cargo doc`; clippy never sees them. Plain `cargo test` runs doctests; `--all-targets` and `cargo nextest` skip them: beside either, add `cargo test --doc`.

## Errors

- **Public library API:** a typed error enum (`thiserror`, or hand-written), `#[non_exhaustive]`, implementing `std::error::Error` and `Send + Sync + 'static`. `Display` messages lowercase, no trailing period.
- **Application code** (binaries and their internal crates): `anyhow::Result`, with `.context()` / `.with_context(|| …)` on every `?` that crosses I/O or parsing, so the message names what failed.
- `?` for propagation; `map_err` for a one-off conversion.
- Panics are for bugs only. In non-test code, handle the `None`/`Err` or return it; `.get()` instead of indexing on untrusted input.
- A broken invariant the types can't rule out (a poisoned lock, a literal that must parse) panics: `.expect("why it holds")` under `#[expect(clippy::expect_used, reason = "…")]`. Never mask it with `unwrap_or_default` or `PoisonError::into_inner`.
- Arithmetic on untrusted input or sizes uses `checked_*` (or `saturating_*` / `wrapping_*` where that is the intent): release builds wrap on overflow silently; only debug builds panic.
- Every public fn that can panic documents `# Panics`, indexing and division included: `missing_panics_doc` sees only explicit panics. Doc examples use `?`.

## Binaries

- `main` returns `ExitCode` for chosen exit codes, or `anyhow::Result<()>` (an `Err` prints its chain to stderr and exits 1). Avoid `std::process::exit`: it skips destructors, so a `BufWriter` on stdout loses its unflushed output.
- `println!` panics when stdout is a closed pipe (`tool | head` exits 101). Write output through `io::stdout().lock()` (in a `BufWriter` for many lines) with `writeln!`, and treat `ErrorKind::BrokenPipe` as a clean exit. Call `flush()` on a `BufWriter` before returning: its `Drop` discards write errors.
- Streams, exit-code values, color, `--help`: the shell-rules skill owns these interface rules; follow it for any CLI.

## Types and ownership

- **Parse, don't validate:** convert raw input once at the boundary (`FromStr` / `TryFrom`) into a newtype with a private field and getter methods. Keep `DerefMut` off it.
- Enums instead of `bool` or `Option` flags as meaningful arguments (`Mode::Overwrite`).
- A closed set of variants is an `enum` matched exhaustively; generics for one type per call site; `dyn Trait` only for an open, heterogeneous set.
- Borrow in parameters (`&str`, `&[T]`, `impl AsRef<Path>`); return owned. Clone only where ownership genuinely forks.
- Iterators over index loops.
- Implement `From` / `TryFrom`; `Into` appears only as a bound.
- Trait bounds go on `impl` blocks, not on struct or enum definitions.
- Derive the common traits where sound (`Debug`, `Clone`, `PartialEq`, `Eq`, `Hash`, `Default`). `Copy` only for plain data; hand-write `Debug` to redact any field holding a secret.
- `Drop` never panics; teardown that can fail gets a `close(self) -> Result`.
- Libraries: a public item has one path. Keep its module private (`mod db; pub use db::Connection;`), never `pub mod db` plus a root re-export.
- `#[must_use]` on results that are a bug to ignore (validators, builders, guards).
- Naming: `as_` cheap borrow, `to_` costly copy, `into_` consuming; getters are `name()`, not `get_name()`.

## Tests

- Unit tests in `#[cfg(test)] mod tests` beside the code; integration tests in `tests/` against the public API; doctests for public examples.
- Helpers in `tests/` return `Result`, and tests that call them return `Result` and use `?`: `allow-unwrap-in-tests` covers `#[test]` fns and `#[cfg(test)]` modules, not helpers in `tests/`, so an `unwrap` there fails the gate.
- `proptest` for invariants of parsers and conversions; `insta` (or `snapbox`/`trycmd`) for CLI output.
- The test seam is a trait you inject (`trait Clock`) with a fake implementation; production code carries no `cfg(test)` branches.
- Edition 2024 makes `std::env::set_var` `unsafe`: pass config in rather than mutating the environment in tests.

## Unsafe and FFI

Denied by default. If FFI makes it unavoidable, `#[expect(unsafe_code, reason = "…")]` on that one module (a crate-level `forbid` would reject this), and give each `unsafe` block a `// SAFETY:` comment and each `unsafe fn` a `# Safety` doc section. Before writing the module, read [references/unsafe-ffi.md](references/unsafe-ffi.md): encapsulation, panic and leak safety, and the rules at the C boundary (`repr(C)`, C enums, panics in `extern "C"` fns).

## Performance

Measure before and after every performance change, in a release build, on the workload the user cares about; keep a change only if the gain beats the noise. A win measured in another codebase is a hypothesis here. The loop, the levers, and the cases they rest on: [references/performance.md](references/performance.md).

## Where things live

| Task | Read |
|---|---|
| How ripgrep, uv, ruff, clap, … set lints, profiles, CI | [references/real-world-configs.md](references/real-world-configs.md) |
| Edition 2024 changes that affect written code | [references/edition-2024.md](references/edition-2024.md) |
| Write `unsafe` or FFI code | [references/unsafe-ffi.md](references/unsafe-ffi.md) |
| Look up std, the Reference, the Nomicon, rustdoc, Cargo, SemVer, an error code, a clippy lint | [references/sources.md](references/sources.md) |
| Make it faster or smaller: the measure-change-remeasure loop and the levers | [references/performance.md](references/performance.md) |
| Profilers, benchmark harnesses, release-profile settings, PGO, allocators | [references/perf-techniques.md](references/perf-techniques.md) |
| Measured cases (Cloudflare, rustc, Android, Oxc, …) to cite for a lever | [references/perf-case-studies.md](references/perf-case-studies.md) |
