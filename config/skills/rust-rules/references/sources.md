# Where to look things up

Prefer these over memory when a detail matters (exact API, lint name, edition behaviour). Newer source wins on conflict.

| Need | Source |
|---|---|
| std API, signatures, stability version | https://doc.rust-lang.org/std/ |
| Language semantics (exact rules) | https://doc.rust-lang.org/reference/ |
| Unsafe code: soundness, layout, FFI, drop and panic safety | The Rustonomicon, https://doc.rust-lang.org/nomicon/ |
| Doc comments, doctest attributes, rustdoc lints | The rustdoc book, https://doc.rust-lang.org/rustdoc/ |
| A compiler error code | `rustc --explain E0499` (offline), or https://doc.rust-lang.org/error_codes/ |
| Stabilization version of a language feature or API | `RELEASES.md` in rust-lang/rust, or the std docs' version tag; for a Cargo feature, https://doc.rust-lang.org/cargo/CHANGELOG.html |
| Concepts, idioms | The Book, https://doc.rust-lang.org/book/ |
| Edition changes | https://doc.rust-lang.org/edition-guide/ |
| Cargo manifest keys, profiles, lints table, config, env vars | https://doc.rust-lang.org/cargo/reference/, or `cargo help <command>` (offline) |
| Whether a library change is SemVer-breaking | The Cargo book's SemVer chapter, https://doc.rust-lang.org/cargo/reference/semver.html |
| A clippy lint: group, default level, config keys | https://rust-lang.github.io/rust-clippy/master/ |
| Library API conventions | https://rust-lang.github.io/api-guidelines/checklist.html |
| A crate's API | https://docs.rs/<crate> |
| Performance techniques | The Rust Performance Book, https://nnethercote.github.io/perf-book/ |

## Known stale spots

- **API Guidelines** predate 2021: they name `error-chain` and `try!` (both gone), say "object-safe" (now "dyn-compatible"), and say to implement `Copy` eagerly. Comprehensive Rust's later advice is to implement `Copy` only on plain data.
- **microsoft/RustTraining** (@278f1d7) still shows `edition = "2021"` and says libraries should not commit `Cargo.lock`. The Cargo FAQ now says to commit it.
- **The Reference's master branch** (a git clone, or `/nightly/reference/`) can describe a feature stable `rustc` still rejects: in 2026-10 it shows `Result<u32, !>`, which 1.99 rejects with E0658. Read the stable URL, or check the version in `RELEASES.md` before relying on a recent rule.
- **The Unstable Book** documents nightly-only features (`#![feature(..)]`, `-Z` flags). Its features (`try` blocks, default field values, deref patterns) are absent from stable code.
- **The error index** shows pre-2024 syntax in its examples (`extern "C" {` without `unsafe`, bare `#[no_mangle]`, `addr_of!`). Rewrite to 2024 syntax before using one.
- **The Command Line Applications in Rust book** (rust-cli) was written for Rust 2018: links pinned to 1.39 docs, Travis CI, example code that drops `writeln!` results. Its crate list (Resources page) holds up; its code is not a model.
- **Pre-2023 blog posts** recommend `lazy_static`, `once_cell`, `async-trait`. std now provides `LazyLock` / `OnceLock`, and `async fn` in traits has been stable since 1.75.
