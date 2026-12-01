# Sources

The newer stable source wins on conflict.

| Question | Authority |
|---|---|
| std API, signatures, stability version | <https://doc.rust-lang.org/std/>; `RELEASES.md` in rust-lang/rust for when a feature stabilized |
| Exact language rules | The Reference, <https://doc.rust-lang.org/reference/> (stable URL) |
| Unsafe: soundness, layout, FFI | The Rustonomicon, <https://doc.rust-lang.org/nomicon/> |
| Doc comments, doctest attributes, rustdoc lints | The rustdoc book, <https://doc.rust-lang.org/rustdoc/> |
| Manifest keys, profiles, lints table | <https://doc.rust-lang.org/cargo/reference/>, or `cargo help <command>`; Cargo changelog for when |
| Whether a change is SemVer-breaking | <https://doc.rust-lang.org/cargo/reference/semver.html> |
| A clippy lint's group, default level, config keys | <https://rust-lang.github.io/rust-clippy/master/> |
| A compiler error | `rustc --explain E0499` |
| Atomic memory orderings | *Rust Atomics and Locks* ch. 3, <https://mara.nl/atomics/memory-ordering.html> |
| Performance techniques | The Rust Performance Book, <https://nnethercote.github.io/perf-book/> |

Known stale spots:

- **API Guidelines** (<https://rust-lang.github.io/api-guidelines/>) predate 2021: they name `error-chain` and `try!`, say "object-safe" (now "dyn-compatible"), and say to implement `Copy` eagerly.
- **microsoft/RustTraining** (@26145f0) still shows `edition = "2021"` and says libraries should not commit `Cargo.lock` (*Effective Rust* Item 25 quotes that old advice); the Cargo FAQ now says to commit it. Its engineering book's `CARGO_ENCODED_RUSTFLAGS` trick is wrong: that variable carries the same flags as `RUSTFLAGS`, and cargo already caps lints in registry and git dependencies. It calls `cargo-careful` stable; the tool needs nightly.
- **More RustTraining mistakes:** `cargo update --locked` as a lockfile check (it fails whenever newer versions exist; use `--locked` on build and test); `deny.toml` keys `vulnerability`, `notice`, `copyleft`, `default` (removed from cargo-deny); `#[doc(cfg(..))]` on stable (unstable); `bincode` (unmaintained, RUSTSEC-2025-0141); `[workspace.lints.rust] warnings = "deny"`; a `with`-closure said to restore state on panic; serde said to reject unknown fields; `#[non_exhaustive]` said to catch a new variant in downstream matches (the `_` arm it forces absorbs it); a SeqLock data race called sound in practice.
- **The Unsafe Code Guidelines** (<https://rust-lang.github.io/unsafe-code-guidelines/>) call themselves largely abandoned; only the glossary is maintained. The Reference and the Rustonomicon decide.
- **burntsushi's error-handling post** (2015, partly updated) leans on `try!`, `Box<Error>`, and `description()`: write `?`, `Box<dyn Error + Send + Sync>` (or `anyhow`), and `Display`/`source()`.
- **The Reference's master branch** (a git clone, or `/nightly/reference/`) can describe a feature stable `rustc` still rejects.
- **The Unstable Book** features (`try` blocks, default field values, deref patterns) are nightly-only: keep them out of stable code.
- **The error index** shows pre-2024 syntax (`addr_of!`, and the forms in [Edition 2024](edition-2024.md)): rewrite an example before using it.
- **The Command Line Applications in Rust book** was written for Rust 2018: its crate list holds up; its code (which drops `writeln!` results) is not a model.
- **Pre-2023 blog posts** recommend `lazy_static`, `once_cell`, and `async-trait`; std has `LazyLock`/`OnceLock`, and `async fn` in traits is stable since 1.75.
