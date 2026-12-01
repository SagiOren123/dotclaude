# Edition 2024

Source: the Edition Guide, <https://doc.rust-lang.org/edition-guide/rust-2024/>. Training data is mostly 2021-era code.

Most 2024 changes are errors (or warnings that `-D warnings` fails) the Gate surfaces on the first build; `cargo fix --edition` migrates old code. Write `unsafe extern "C" { … }`, `#[unsafe(no_mangle)]` and the other unsafe attributes, an `unsafe {}` block around each unsafe operation inside an `unsafe fn`, `r#gen` for an identifier named `gen`, `r#"…"#` for a raw string, and, in `Cargo.toml`, `[package]` and hyphenated keys (`dev-dependencies`, `default-features`). Never reference a `static mut` (use atomics, `Mutex`, or `LazyLock`), and in a pattern that already binds by reference, drop the `ref`/`mut`/`&` (`Some(x)` on a `&Option<u8>`) or write the whole pattern explicitly (`&Some(x)`), never `Some(&x)`. Never-type fallback is now `!`: where inference used to pick `()`, annotate it (`f::<()>()?`).

These compile, but behave or read differently:

| Change | Write this |
|---|---|
| RPIT captures every in-scope lifetime | Drop the `Captures` / `+ '_` tricks; narrow with `impl Trait + use<'a, T>` |
| `if let` scrutinee temporaries drop before `else` | A lock guard in the scrutinee is released before the `else` branch runs |
| Tail-expression temporaries drop before locals | Fixes old borrow errors at block ends; write the tail expression directly, without a workaround for them |
| `expr` macro fragment also matches `const {}` and `_` | Use `expr_2021` where a macro relied on the old match |
| `Box<[T]>` implements `IntoIterator` by value | `boxed.into_iter()` yields `T`, not `&T` |
| `resolver = "3"` implied by the package edition | Resolution respects `rust-version`. A virtual workspace has no edition: set `resolver = "3"` in its `[workspace]`, or it falls back to `"1"` with a warning |
| A member's `default-features = false` overrides the inherited workspace dependency (Rust 1.99+) | Turn default features off in the member. Older cargo rejects it: below `rust-version = "1.99"`, set it in `[workspace.dependencies]` instead |
| Doctests merged into one binary | Each still runs in its own process, but line numbers shift: mark a doctest that checks `line!()` or `Location::caller()` `standalone_crate` |
