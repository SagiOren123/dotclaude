---
name: rust-rules
description: "Non-negotiables for any Rust code: edition 2024, Cargo.toml lints, errors, types, tests, unsafe and FFI, CLI binaries, and performance work (profiling, type size, allocations, binary size) when it is slow, uses too much memory, or a hot path needs work. Load before writing, changing, fixing, reviewing, or optimizing it, including a snippet in a chat answer."
---

# Rust Engineering

Non-negotiable means you never drop one of these rules on your own judgement. Where the project's own config, its CLAUDE.md, or the user says otherwise, follow that and name the rule you are departing from.

**Scope:** the language, std, and cargo toolchain, for CLIs and small libraries. Async runtimes and frameworks are out.

Sections link their part of [reference.md](reference.md), which holds the details and the evidence. Before stating an API, a lint, or edition behaviour as fact, check it against [Sources](reference.md#sources), which also lists the guides that have gone stale.

## Baseline

- **Edition 2024**, stable toolchain, `rust-version` declared in `[package]`. Write 2024 code: `let` chains, `LazyLock`/`OnceLock` from std for lazy globals (not `lazy_static`/`once_cell`), `use<..>` to narrow RPIT captures, `cfg_select!` for cfg dispatch (1.95+). The changes that compile but behave or read differently: [Edition 2024](reference.md#edition-2024).
- **Lints live in `Cargo.toml`** (`[lints]`, or `[workspace.lints]` + `lints.workspace = true` per member), never in `#![deny(warnings)]` source attributes. Start from [templates/Cargo.toml](templates/Cargo.toml) and [templates/clippy.toml](templates/clippy.toml). The settings below are restated because an existing project never loads the template:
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

- **A published library**, internals included since they feed its API: a typed error enum (`thiserror`, or hand-written), `#[non_exhaustive]`, implementing `std::error::Error` and `Send + Sync + 'static`. `Display` messages lowercase, no trailing period.
- **Application code** (a binary and its internal crates, lib or bin): `anyhow::Result`, with `.context()` / `.with_context(|| …)` on every `?` that crosses I/O or parsing, so the message names what failed.
- Panics are for bugs only. In non-test code, handle the `None`/`Err` or return it; `.get()` instead of indexing on untrusted input.
- A broken invariant the types can't rule out (a poisoned lock, a literal that must parse) panics: `.expect("why it holds")` under `#[expect(clippy::expect_used, reason = "…")]`. Never mask it with `unwrap_or_default` or `PoisonError::into_inner`.
- Arithmetic on untrusted input or sizes uses `checked_*` (or `saturating_*` / `wrapping_*` where that is the intent): release builds wrap on overflow silently; only debug builds panic.
- Every public fn that can panic documents `# Panics`, indexing and division included: `missing_panics_doc` sees only explicit panics. Doc examples use `?`.

## Binaries

- `main` returns `ExitCode` for chosen exit codes, or `anyhow::Result<()>` (an `Err` prints its chain to stderr and exits 1). Never `std::process::exit`: it skips destructors, so a `BufWriter` on stdout loses its unflushed output. The template's `clippy::exit` deny skips `main`, so the Review grep covers it there.
- `println!` panics when stdout is a closed pipe (`tool | head` exits 101). Write output through `io::stdout().lock()` (in a `BufWriter` for many lines) with `writeln!`, and treat `ErrorKind::BrokenPipe` as a clean exit. Call `flush()` on a `BufWriter` before returning: its `Drop` discards write errors.
- Streams, exit-code values, color, `--help`: the shell-rules skill owns these interface rules; follow it for any CLI.

## Types and ownership

- **Parse, don't validate:** convert raw input once at the boundary (`FromStr` / `TryFrom`) into a newtype with a private field and getter methods. Keep `DerefMut` off it.
- Enums instead of `bool` or `Option` flags as meaningful arguments (`Mode::Overwrite`).
- A closed set of variants is an `enum` matched exhaustively; generics for one type per call site; `dyn Trait` only for an open, heterogeneous set.
- Borrow in parameters (`&str`, `&[T]`, `impl AsRef<Path>`); return owned. Clone only where ownership forks.
- Trait bounds go on `impl` blocks, not on struct or enum definitions.
- `Copy` only for plain data. Hand-write `Debug` to redact any field holding a secret.
- `Drop` never panics; teardown that can fail gets a `close(self) -> Result`.
- Libraries: a public item has one path. Keep its module private (`mod db; pub use db::Connection;`), never `pub mod db` plus a root re-export.
- `#[must_use]` on results that are a bug to ignore (validators, builders, guards).

## Tests

- Helpers in `tests/` return `Result`, and tests that call them return `Result` and use `?`: `allow-unwrap-in-tests` covers `#[test]` fns and `#[cfg(test)]` modules, not helpers in `tests/`, so an `unwrap` there fails the gate.
- `proptest` for invariants of parsers and conversions; `insta` (or `snapbox`/`trycmd`) for CLI output.
- The test seam is a trait you inject (`trait Clock`) with a fake implementation; production code carries no `cfg(test)` branches.
- Edition 2024 makes `std::env::set_var` `unsafe` (and racy across test threads): pass config in rather than mutating the environment in tests.

## Unsafe and FFI

If FFI makes `unsafe` unavoidable, `#[expect(unsafe_code, reason = "…")]` on that one module (a crate-level `forbid` would reject this), and give each `unsafe` block a `// SAFETY:` comment and each `unsafe fn` a `# Safety` doc section. Before writing the module, read [Unsafe and FFI](reference.md#unsafe-and-ffi): encapsulation, panic and leak safety, and the rules at the C boundary (`repr(C)`, C enums, panics in `extern "C"` fns).

## Performance

Measure before and after every performance change, in a release build, on the workload the user cares about; keep a change only if the gain beats the noise. A win measured in another codebase is a hypothesis here: label it as one, and cite the measured case it rests on. Before the first change, read [Performance](reference.md#performance): the loop, the levers, the tools, and the cases. For a read-only review that only names suspects, the `static-performance` skill is enough.

## Review

For someone else's Rust, or your own diff before calling it done:

1. Grep the diff for `.clone()`, `unwrap_or_default`, `into_inner`, `pub mod`, `dyn `, `bool` parameters, `unsafe`, `process::exit`, `[` indexing on input, and `+`, `-`, `*`, `/`, `%` on lengths or input-derived values. Each hit is justified by a rule above or rewritten.
2. Walk every rule in each section the diff touches. Each finding names the rule and the line.

Done when every grep hit is resolved, every touched section has been walked, and, for your own change, the Gate passes.
