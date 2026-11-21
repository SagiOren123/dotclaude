---
name: rust-rules
description: "Non-negotiables for any Rust code: edition 2024, Cargo.toml lints, errors, types, tests, unsafe and FFI, CLI binaries, and performance work (slow code, memory use, hot paths, profiling, type size, allocations, binary size). Load before writing, changing, fixing, reviewing, or optimizing it, including a snippet in a chat answer."
---

# Rust Engineering

Non-negotiable: never drop a rule on your own judgement. Where the project's config, its CLAUDE.md, or the user says otherwise, follow that and name the rule you depart from.

**Scope:** the language, std, and cargo, for CLIs and small libraries. For code bound to an async runtime or framework, say so and apply only Gate and Errors.

Details and evidence: [reference.md](reference.md). When unsure of an API, lint, or edition fact, check [Sources](reference.md#sources).

## Baseline

- **Edition 2024**, stable toolchain, `rust-version` = the oldest toolchain you support (let chains need 1.88). Use `let` chains, std `LazyLock`/`OnceLock`, `use<..>` to narrow RPIT captures, `cfg_select!` (1.95+), `std::mem::DropGuard` for a scope guard (1.100+). Traps that compile: [Edition 2024](reference.md#edition-2024).
- **Lints are the rules:** [templates/lints.toml](templates/lints.toml) and [templates/clippy.toml](templates/clippy.toml). Fix the code a lint flags. To quiet one on one item: `#[expect(lint, reason = "…")]`, never `#[allow]`.
  - New crate (fresh `cargo new`, or `src/` holding only a stub) with no `[lints]`: from its root, `cat <skill dir>/templates/lints.toml >> Cargo.toml && cat <skill dir>/templates/clippy.toml >> clippy.toml`. Workspace: at the root, `sed 's/^\[lints\./[workspace.lints./' <skill dir>/templates/lints.toml >> Cargo.toml`, the same `clippy.toml` append, and `printf '\n[lints]\nworkspace = true\n' >> Cargo.toml` in each member.
  - Existing code: keep its `[lints]`. With none, run the Gate on its config as it stands and propose the lints in the hand-back: appending them would flag code the task never touched.
- **Commit `Cargo.lock`**, libraries included.

## Gate

Done when this passes. Run it as one command; rerun all of it after each fix:

```bash
cargo fmt --all && cargo clippy --workspace --all-targets --message-format short -q -- -D warnings && cargo test --workspace -q && RUSTDOCFLAGS="-D warnings" cargo doc --workspace --no-deps -q
```

CI: `cargo fmt --all --check`, and `--locked` on the other three. Keep `-D warnings` on the command line, never in `#![deny(warnings)]`: a new toolchain lint then breaks your CI, not your users' builds.

## Errors and untrusted input

| Code | Error type | Message |
|---|---|---|
| Published library, internals included | `thiserror` (or hand-written) enum, `#[non_exhaustive]`, `Error + Send + Sync + 'static` | `Display` lowercase, no trailing period |
| Application: a binary and its internal crates | `anyhow::Result` | `.context()` / `.with_context(\|\| …)` on each `?` across I/O or parsing, naming what failed |

- **Untrusted input:** parse it once at the boundary (`FromStr`/`TryFrom`) into a newtype with a private field, getters, and no `DerefMut`. Then `.get()`, not indexing; `checked_*` (or `saturating_*`/`wrapping_*` where intended) on sizes and arithmetic: release builds wrap silently.
- **Every `Err` is propagated (`?`) or handled** in an `else` or `match` arm. These drop it silently: `if let Ok(x) = f()` with no `else`; `filter_map(Result::ok)` or `.flatten()` over `Result`s from `lines()`, `read_dir`, or WalkDir; and the `map_while(Result::ok)` that clippy's `lines_filter_map_ok` suggests, which stops at the first error.
- **Broken invariant** the types can't rule out (poisoned lock, a literal that must parse): `.expect("why it holds")` under `#[expect(clippy::expect_used, reason = "…")]`. Never mask it with `unwrap_or_default` or `PoisonError::into_inner`.
- **No `panic::catch_unwind`** except inside an exported `extern "C"` fn ([Unsafe and FFI](reference.md#unsafe-and-ffi)): it does nothing under `panic = "abort"`, so never rely on it to recover.
- **`# Panics`** on every public fn that can panic, indexing and division included: `missing_panics_doc` sees only explicit panics. Doc examples use `?`.

## I/O

- **Text input:** `lines()` strips `\n`/`\r\n`, and it and `read_line` fail on non-UTF-8 bytes. To keep bytes exact, `read_until(b'\n', &mut buf)` into one `Vec<u8>` cleared before each call, then `strip_suffix(b"\n")` (`trim_ascii_end()` also eats trailing whitespace).
- **Paths** stay `PathBuf`/`&Path` end to end, `.display()` only in messages: a `String` can't hold a non-UTF-8 name.
- **Directory order** from `read_dir` and WalkDir depends on the platform and filesystem: sort before output or assertions (`WalkDir::sort_by_file_name()`).
- **Flush** every buffering writer (`BufWriter`, `csv::Writer`) before it drops: `Drop` discards write errors.

## Binaries

- `main` returns `ExitCode` or `anyhow::Result<()>` (an `Err` prints its chain, exits 1). Never `process::exit` in `main` either, where `clippy::exit` is blind: `process::exit` skips destructors, so a stdout `BufWriter` loses output.
- Output: `writeln!` to `io::stdout().lock()`, in a `BufWriter` for many lines. `ErrorKind::BrokenPipe` is a clean exit (`tool | head`). Flush the writer before returning ([I/O](#io)).
- Streams, exit codes, color, `--help`: the shell-rules skill.

## Types

- A meaningful argument is an enum (`Mode::Overwrite`), never a `bool` or `Option` flag. Closed set: `enum`, matched exhaustively. One type per call site: generics. Open, heterogeneous set: `dyn Trait`.
- Hold a secret in `secrecy::SecretString` (redacted `Debug`, zeroized on drop), or hand-write `Debug` to redact it.
- `Drop` never panics; fallible teardown is `close(self) -> Result`.
- Library: one path per public item. `mod db; pub use db::Connection;`, never `pub mod db` plus a re-export.
- Publishing a library: first read [Published crate](reference.md#published-crate).
- Annotate the binding when a call's return type is generic (`.into()`, `.parse()`, `.collect()`) or a long iterator chain ends in a value: `let port: u16 = s.parse()?`, not `s.parse::<u16>()?`. Where the compiler forces a turbofish, `collect::<Vec<_>>()` is fine.
- `#[must_use]` on a result that is a bug to ignore (validator, builder, guard).

## Tests

- Helpers in `tests/` and the tests that call them return `Result` and use `?`: `allow-unwrap-in-tests` skips `tests/` helpers.
- Assert values, so a failure prints them: `assert_eq!(v, [])` for an empty collection, never `assert!(v.is_empty())`.
- `proptest` for parser and conversion invariants; `insta` (or `snapbox`/`trycmd`) for CLI output. A parser of untrusted bytes also gets a `cargo fuzz` target (`cargo fuzz init`, then `cargo +nightly fuzz run <target>`).
- Test seam: pass in what the code reads. A value read once (`today`, a seed) is a parameter; I/O is `impl BufRead` / `impl Write` (tests pass `&b"…"[..]` and `&mut Vec<u8>`); something that changes during the run is an injected trait (`trait Clock`) with a fake. No `cfg(test)` branches in production code.
- `env::set_var` and fixed file paths race across test threads: pass config in, and give each test its own `tempfile::tempdir()`, also for a path that must not exist.

## Unsafe and FFI

Only where FFI forces it: `#[expect(unsafe_code, reason = "…")]` on that one module, and a `// SAFETY:` comment on each `unsafe` block. First read [Unsafe and FFI](reference.md#unsafe-and-ffi).

## Performance

- Measure before and after each change, in a release build, on the user's workload; keep a change only if the gain beats the noise.
- Workload or metric (wall time, peak memory) unstated: propose one and ask. With no answer, use the main CLI path and wall time, and say so.
- Compare in one call, old binary copied aside: `hyperfine -N -w 1 -r 5 './old args' './new args'` (no `-N` for pipes or redirects).
- A win measured elsewhere is a hypothesis: label it, and cite its case in [measured-cases.md](measured-cases.md).
- Before the first change, read [Performance](reference.md#performance). Claim design: the `measure-design` skill. Read-only suspect list: the `static-performance` skill.

## Review

For someone else's Rust, or your own diff before calling it done:

1. Run `git diff -U0 -- '*.rs' | rg -n '^\+.*(\.clone\(\)|unwrap_or_default|into_inner|pub mod |dyn |unsafe|process::exit|\w\[|\s[-+*/%]=?\s)'` (whole code: `rg -n --type rust '<same pattern>'`). Justify each hit by a rule above, or rewrite it.
2. Walk every rule in each section the diff touches. Each finding names the rule and the line.

Done when every hit is resolved, every touched section is walked, and, for your own change, the Gate passes.
