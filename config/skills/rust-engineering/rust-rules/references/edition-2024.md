# Edition 2024: changes that affect code you write

Source: the Edition Guide, https://doc.rust-lang.org/edition-guide/rust-2024/ (one page per item). Training data is mostly 2021-era code; these are the places it goes wrong.

## Language

| Change | Write this |
|---|---|
| `let` chains in `if` / `while` | `if let Some(x) = a && x > 0 { … }` instead of nested `if let` |
| RPIT captures every in-scope lifetime | Drop the `Captures` / `+ '_` tricks; narrow with `impl Trait + use<'a, T>` |
| `if let` scrutinee temporaries drop before `else` | A lock guard in the scrutinee is released before the `else` branch runs |
| Tail-expression temporaries drop before locals | Fixes old borrow errors at block ends; don't add workarounds for them |
| Match ergonomics tightened | No `ref` / `mut` / `&` inside a pattern already binding by reference |
| `unsafe extern "C" { … }` required | Every `extern` block is written `unsafe extern` |
| Unsafe attributes | `#[unsafe(no_mangle)]`, `#[unsafe(export_name = …)]`, `#[unsafe(link_section = …)]` |
| `unsafe_op_in_unsafe_fn` warns | Wrap unsafe operations in an `unsafe {}` block inside an `unsafe fn` |
| `static_mut_refs` is deny | Use atomics, `Mutex`, or `LazyLock` instead of `static mut` |
| Never-type fallback is `!`, not `()` | Annotate the type where inference used to pick `()`: `f::<()>()?`, `\|\| -> () { panic!() }`; `never_type_fallback_flowing_into_unsafe` is deny |
| `expr` macro fragment also matches `const {}` and `_` | Use `expr_2021` where a macro relied on the old match |
| `gen` is a reserved keyword | Rename identifiers called `gen` (or `r#gen`) |
| `#"foo"#` and `##` are reserved syntax | Write raw strings with the `r` prefix: `r#"foo"#` |

## Standard library

| Change | Effect |
|---|---|
| `std::env::set_var` / `remove_var` and `CommandExt::before_exec` are `unsafe` | Tests that mutate the environment need `unsafe` and are racy; pass config in instead. Use `pre_exec` over `before_exec` |
| `Future` / `IntoFuture` in the prelude | Can make a same-named method call ambiguous |
| `Box<[T]>` implements `IntoIterator` by value | `boxed.into_iter()` yields `T`, not `&T` |

## Cargo and tooling

| Change | Effect |
|---|---|
| `resolver = "3"` implied by the package edition | Dependency resolution respects `rust-version`. A virtual workspace has no edition: set `resolver = "3"` in its `[workspace]`, or it falls back to `"1"` with a warning |
| `[project]` and underscore keys removed | Write `[package]`, `dev-dependencies`, `default-features` |
| A member's `default-features = false` overrides the inherited workspace dependency (Rust 1.99+) | Turn default features off in the member itself. Older cargo rejects it: below `rust-version = "1.99"`, set `default-features = false` in `[workspace.dependencies]` instead |
| Doctests merged into one binary | Each still runs in its own process, but line numbers shift: mark a doctest that checks `line!()` or `Location::caller()` `standalone_crate` |
| rustfmt `style_edition` | Formatting follows the 2024 style edition by default |
