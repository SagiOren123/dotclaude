# Where to look things up

Prefer these over memory when a detail matters (exact API, lint name, edition behaviour). Newer source wins on conflict.

| Need | Source |
|---|---|
| std API, signatures, stability version | https://doc.rust-lang.org/std/ |
| Language semantics (exact rules) | https://doc.rust-lang.org/reference/ |
| Concepts, idioms | The Book, https://doc.rust-lang.org/book/ |
| Edition changes | https://doc.rust-lang.org/edition-guide/ |
| Cargo manifest keys, profiles, lints table | https://doc.rust-lang.org/cargo/reference/ |
| A clippy lint: group, default level, config keys | https://rust-lang.github.io/rust-clippy/master/ |
| Library API conventions | https://rust-lang.github.io/api-guidelines/checklist.html |
| A crate's API | https://docs.rs/<crate> |
| Performance techniques | The Rust Performance Book, https://nnethercote.github.io/perf-book/ |

## Known stale spots

- **API Guidelines** predate 2021: they name `error-chain` and `try!` (both gone), say "object-safe" (now "dyn-compatible"), and say to implement `Copy` eagerly. Comprehensive Rust's later advice is to implement `Copy` only on plain data.
- **microsoft/RustTraining** (@278f1d7) still shows `edition = "2021"` and says libraries should not commit `Cargo.lock`. The Cargo FAQ now says to commit it.
- **Pre-2023 blog posts** recommend `lazy_static`, `once_cell`, `async-trait`. std now provides `LazyLock` / `OnceLock`, and `async fn` in traits has been stable since 1.75.
