# Published crate

For a library other crates depend on. Source: the Cargo SemVer guide, <https://doc.rust-lang.org/cargo/reference/semver.html>.

- Before each release: `cargo semver-checks`. It does not catch every type change.
- Before each release: `cargo deny check` (after a one-time `cargo deny init` writes `deny.toml`), which runs advisories, bans, licenses, and sources.
- Prove the declared lower bounds: `cargo +nightly update -Z direct-minimal-versions && cargo check --all-targets`, then `git checkout Cargo.lock`. A failure means a `Cargo.toml` requirement older than the code needs: raise it.
- `#[non_exhaustive]` on a public enum, or a struct with all-pub fields, that may grow, set when the type is first published: adding it later is a major change. Always on one with a `cfg(feature)` variant or field.
- A dependency's type in your public API makes its major bump yours: keep it internal (newtype, `impl Trait`), or re-export the crate (`pub use dep;`) and release a major version when it does.
- A trait other crates may call but never implement is sealed: `pub trait Foo: private::Sealed`, with `mod private { pub trait Sealed {} }`. You can then add methods in a minor release (a name clash with another trait's method can still break callers), and your code may rely on every impl being yours. Sealing an already public trait is a major change.
- `#[non_exhaustive]` has no effect inside its own crate: leave it off a binary's internal enums, and test the wildcard requirement from `tests/` or a `compile_fail` doctest.
- Adding a trait item that makes a public trait non-dyn-compatible is a major change (such as an associated const, or a generic method or `-> Self` without `where Self: Sized`). A trait meant for `dyn` gets a test that compiles `let _: Option<Box<dyn Trait>> = None;`.
- Pin the auto traits of public types: `const _: () = { const fn check<T: Send + Sync>() {} check::<Foo>(); };`. A new `Rc` field silently drops `Send` and `Sync`; a `Cell` field drops `Sync`.
- A `#[macro_export]` macro reaches items as `$crate::…`, never `crate::` or the crate's name, which breaks when a user renames the dependency.
- `Borrow<U>` only when the type's `Eq`, `Ord`, and `Hash` match `U`'s; otherwise `AsRef<U>`.
- Uncomment both `# Libraries:` lints in [templates/lints.toml](../templates/lints.toml). Derive `Clone` (except where [Types](types.md) forbids it), `PartialEq` (`Eq`, `Hash`, `Ord`, `Default` where they mean something) on public types; `Copy` only on a type that will stay a plain value: removing a derive is a major change.
- Features are additive: enabling one never removes an item or disables functionality (Cargo unifies features across the graph). CI: `cargo hack check --feature-powerset --workspace` (`--each-feature` when the powerset is large). Moving existing code behind a feature is a major change.
- A feature that needs another lists it (`std = ["alloc"]`). Choose a platform with `cfg(unix)`/`cfg(target_os = …)` and `[target.'cfg(..)'.dependencies]`, never a feature.
- `rust-version` below current stable: CI also runs `cargo hack check --rust-version --workspace --all-targets --ignore-private`. Raising `rust-version` is a minor release.
