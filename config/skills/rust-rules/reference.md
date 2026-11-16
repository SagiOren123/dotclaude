# rust-rules reference

## Edition 2024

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

## Published crate

For a library other crates depend on. Source: the Cargo SemVer guide, <https://doc.rust-lang.org/cargo/reference/semver.html>.

- Before each release: `cargo semver-checks`. It does not catch every type change.
- Before each release: `cargo deny check` (after a one-time `cargo deny init` writes `deny.toml`), which runs advisories, bans, licenses, and sources.
- Prove the declared lower bounds: `cargo +nightly update -Z direct-minimal-versions && cargo check --all-targets`, then `git checkout Cargo.lock`. A failure means a `Cargo.toml` requirement older than the code needs: raise it.
- `#[non_exhaustive]` on a public enum, or a struct with all-pub fields, that may grow, set when the type is first published: adding it later is a major change. Always on one with a `cfg(feature)` variant or field.
- A dependency's type in your public API makes its major bump yours: keep it internal (newtype, `impl Trait`), or re-export the crate (`pub use dep;`) and release a major version when it does.
- Uncomment both `# Libraries:` lints in [templates/lints.toml](templates/lints.toml). Derive `Clone`, `PartialEq` (`Eq`, `Hash`, `Ord`, `Default` where they mean something) on public types; `Copy` only on a type that will stay a plain value: removing a derive is a major change.
- Features are additive: enabling one never removes an item or disables functionality (Cargo unifies features across the graph). CI: `cargo hack check --feature-powerset --workspace` (`--each-feature` when the powerset is large). Moving existing code behind a feature is a major change.
- `rust-version` below current stable: CI also runs `cargo hack check --rust-version --workspace --all-targets --ignore-private`. Raising `rust-version` is a minor release.

## Unsafe and FFI

Sources: the Rustonomicon, the Reference (`behavior-considered-undefined`, `items/external-blocks`, `type-layout`), the Cargo book (`build-scripts`). The Reference wins where they disagree.

### Encapsulation

- **Sound** means no safe caller can cause undefined behaviour, whatever it passes, not only for the inputs today's callers pass.
- An invariant the `unsafe` code relies on (a length, a non-null pointer, an initialised range) lives in a private field of a type in one small module: privacy is the only boundary that holds.
- Wrap each raw `extern` fn in a safe fn that checks its preconditions, and export only the wrapper. A foreign resource gets a wrapper type whose `Drop` frees it.
- Never trust caller-supplied generic code: a user's `Ord`, `Hash`, or closure may be wrong, and the module must stay sound anyway.

### Panic and leak safety

- Unsafe code that calls caller code (`clone`, `Ord::cmp`, a closure) while its state is transiently invalid stays sound if that call panics or a `?` returns early: set `len` after the loop, or hold a drop guard that restores the invariant.
- `mem::forget` is safe, so a destructor may never run. Soundness never depends on `Drop`; make the state safe up front (a draining `Vec` sets its length to 0 first).

### The C boundary

- Every type that crosses is `#[repr(C)]` (or `#[repr(transparent)]` over a C type). `repr(Rust)` layout is unspecified: never transmute or reinterpret it.
- A C enum arrives as an integer: model it as `c_int` plus `const`s, or a `#[repr(transparent)]` newtype. A Rust enum receiving an out-of-range value is undefined behaviour.
- A panic that reaches an `extern "C"` fn aborts the process, even when the caller wrapped the call in `catch_unwind`. Wrap the body in `std::panic::catch_unwind` inside the exported fn and return an error code; use `"C-unwind"` only when unwinding must cross.
- An opaque C struct is `#[repr(C)] pub struct Foo { _data: (), _marker: PhantomData<(*mut u8, PhantomPinned)> }`, used only behind pointers. A nullable C fn pointer from C is `Option<unsafe extern "C" fn(..)>`; a safe `extern "C" fn` only for a Rust fn you pass to C.
- Strings: `c"…"` literals for constants (`&'static CStr`), `CString` to build one, `CStr::from_ptr` to borrow one. Bound any reference made from a raw pointer by the wrapper fn's signature; an unbounded lifetime outlives the data.
- Free memory with the allocator that made it: C memory with the C library's free fn; a `CString::into_raw` / `Box::into_raw` pointer only by its `from_raw`, inside a Rust fn you export for C to call.
- In `unsafe extern "C" { … }`, mark an item `safe fn` only when the C function is sound for every argument value.
- Prefer `bindgen` / `cbindgen` over hand-written declarations for a real header.
- Build bundled C with the `cc` crate in `build.rs`. Print `cargo::rerun-if-changed=` for each input (without one, any change in the package reruns the script), write only under `OUT_DIR`, and read the target from `CARGO_CFG_TARGET_*`: `cfg!` in a build script describes the host.

### Memory and layout

- Never create a reference to uninitialised or unaligned data: `MaybeUninit<T>`, `&raw const` / `&raw mut` for a field pointer, `ptr::read_unaligned` for a packed field.
- `&T` to `&mut T` by transmute or cast is always undefined behaviour: shared mutation goes through `UnsafeCell` (or `Cell`, `RefCell`, `Mutex`).
- Never hold `&T` / `&mut T` over a C object's bytes across a call that lets C read or write them: the reference asserts aliasing and initialisation C does not respect. Keep the raw pointer (in a `FooRef<'a>` handle) and reach fields through `&raw` / `ptr::read`; if C writes concurrently, use atomics or `read_volatile` per C's contract.
- An owning raw pointer is `NonNull<T>` plus `PhantomData<T>`; `unsafe impl Send/Sync` carries the `where T: Send` (or `Sync`) bounds the owned `T` would need, and a `// SAFETY:` comment. Implement `Send`/`Sync` for a foreign handle only where the C library documents that thread-safety; a raw-pointer field already makes the wrapper `!Send + !Sync`.

### Test

Run the tests under Miri: `cargo +nightly miri test`. It catches undefined behaviour ordinary tests pass (aliasing, uninitialised reads, out-of-bounds pointer arithmetic). By default it does not run foreign C code: test the Rust side of the boundary with a Rust fake, and mark tests that reach C `#[cfg_attr(miri, ignore)]`.

For the real C side, also run the tests under AddressSanitizer, with the bundled C built `-fsanitize=address`: `RUSTFLAGS=-Zsanitizer=address RUSTDOCFLAGS=-Zsanitizer=address cargo +nightly test -Zbuild-std --target <host triple>` (Unstable Book, `compiler-flags/sanitizer`). It catches the use-after-free, double free, and out-of-bounds access across the boundary that Miri cannot reach.

## Performance

### Loop

Every change goes through this loop; each step ends on its criterion.

1. **Baseline.** Measure the workload the user cares about in a release build: wall time (`hyperfine`), throughput (criterion / divan), or peak memory (`dhat-rs`, heaptrack, `/usr/bin/time -v`). *Done:* a number, the command that produced it, and the commit.
2. **Locate.** Profile the same workload: a flamegraph for CPU, an allocation profile for memory, `size_of` (or nightly `-Zprint-type-sizes`) for hot types. *Done:* the hot function, allocation site, or type is named, with its share of the total.
3. **Change one thing**, choosing from the levers below by expected payoff for this hot spot. *Done:* one change, Gate still green.
4. **Re-measure** with the step 1 command. Keep the change only if the gain beats run-to-run noise, measured as the `measure-design` skill's performance vetting requires (run count, spread, limiter); otherwise revert it. *Done:* before → after numbers, reported with the commit.

### Levers

- **Layout**, where the biggest documented memory wins come from: `Box<[T]>`/`Box<str>` for frozen data (drops the capacity word; `into_boxed_slice` may reallocate to drop spare capacity); box the rare large enum variant (`large_enum_variant`), at the cost of an allocation per value and scattered data; `u32`/`u16` indices instead of `usize` or pointers in large collections (store `i + 1` in `Option<NonZeroU32>`: still 4 B, no sentinel value); `ThinVec` (1 word) for often-empty vecs.
- **Check the layout, then the thresholds.** Alignment padding can eat a narrowed field: check `size_of` after any shrink, and use `[u8; N]` with getters rather than `#[repr(packed)]` and its unaligned-reference hazard. Memory scales per byte; speed follows thresholds: a 64 B cache line, and the 128 B size above which LLVM moves values with `memcpy`. Pin hot sizes: `const _: () = assert!(std::mem::size_of::<Expr>() == 64);` under `#[cfg(target_arch = "x86_64")]`.
- **Allocation:** `with_capacity` when the size is known; reuse a buffer with `clear()` (`read_line` into one `String`, not `lines()`); `clone_from`; `SmallVec`/`ArrayVec`, `smol_str` (immutable, cheap clone) or `compact_str` for small inline data; `Cow` when most values pass through unchanged; an arena (`bumpalo`, which never runs `Drop`, or a `Vec<Node>` with `u32` links, whose `clear()` is O(1) only while the nodes own nothing) for many nodes sharing one lifetime; update a uniquely owned tree in place (`&mut` + `mem::replace`, or `Rc::make_mut`) instead of rebuilding it each pass. Borrowing instead of owning cuts allocation count but can raise peak memory by keeping the whole source alive.
- **Algorithm** in the hot loop: invert the lookup (iterate the small side); CSR (offsets + one edge array) instead of `Vec<Vec<_>>` for a graph built once; write output directly instead of building an intermediate object; a trie or perfect hash only after benchmarking it against `HashMap` and `match`.
- **Bounds checks:** leave them unless a profile names them; LLVM vectorizes around many (the Goose entry's `blur` in [measured-cases.md](measured-cases.md)).
- **Build:** `[profile.release]` in [templates/Cargo.toml](templates/Cargo.toml). `lto = false`, the default, still runs thin-local LTO; only `"off"` disables it. `panic = "abort"` if nothing uses `catch_unwind` (tests, benches, build scripts, and proc macros ignore the setting); `opt-level = "s"`/`"z"` for size; PGO when you have a representative workload, BOLT on top; `-C target-cpu=native` only for binaries that never leave the machine.
- **Monomorphization** (binary size, compile time): find the bloat with `cargo llvm-lines`; in a generic fn taking `impl AsRef<Path>`/`Into<String>`, convert, then call a non-generic inner fn, as `std::fs::read` does.
- **Allocator,** in binaries only, never libraries, when RSS ratchets up from fragmentation: `tikv-jemallocator` 0.7 (gated `#[cfg(not(target_env = "msvc"))]`) or `mimalloc` 0.1 (its `secure` feature costs about 10%). Measure RSS and throughput under real load.

### Tools

Versions as of 2026-10-13; **[nightly]** needs a nightly toolchain.

| Tool | Notes |
|---|---|
| criterion 0.8 | `[[bench]] harness = false`. Use `std::hint::black_box`, not `criterion::black_box`; the book online still shows 0.3 |
| divan 0.1 | `#[divan::bench(args = […])]`; `AllocProfiler` counts allocations |
| `cargo flamegraph` | Run `cargo flamegraph --profile profiling` (below): release strips symbols. With lld (the x86_64 Linux default since 1.90) or mold, add `-C link-arg=-Wl,--no-rosegment` or stack traces break |
| samply, perf, Cachegrind | Prefer Cachegrind's instruction counts when wall time is noisy |
| dhat-rs 0.3 | Behind a `dhat-heap` feature; one profiler at a time; `process::exit` skips its output |
| heaptrack | Linux; profile the built binary, not `cargo run` |
| `RUSTFLAGS=-Zprint-type-sizes` | Full layout, padding, and enum variants. **[nightly]** |

A `[profile.profiling]` with `inherits = "release"`, `debug = "line-tables-only"`, and `strip = false` keeps line info and symbols without changing release; without `strip = false` it inherits release's `strip = true` and profilers get no symbols. `-C force-frame-pointers=yes` gives better stacks at a small runtime cost.

PGO with cargo-pgo 0.3: `cargo pgo build`, `cargo pgo run` (or `test`/`bench`) on a representative workload, `cargo pgo optimize`. BOLT (experimental): `cargo pgo bolt build --with-pgo`, run the `-bolt-instrumented` binary on the workload, then `cargo pgo bolt optimize --with-pgo`. BOLT fails with linker errors on a stripped binary: build with `CARGO_PROFILE_RELEASE_STRIP=false`. Plain rustc: `-Cprofile-generate=/abs/dir`, run, `llvm-profdata merge` (from `rustup component add llvm-tools`), `-Cprofile-use=merged.profdata`. An unrepresentative workload can make the binary slower, and `cargo install` builds get no PGO.

## Sources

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
| Performance techniques | The Rust Performance Book, <https://nnethercote.github.io/perf-book/> |

Known stale spots:

- **API Guidelines** (<https://rust-lang.github.io/api-guidelines/>) predate 2021: they name `error-chain` and `try!`, say "object-safe" (now "dyn-compatible"), and say to implement `Copy` eagerly.
- **microsoft/RustTraining** (@278f1d7) still shows `edition = "2021"` and says libraries should not commit `Cargo.lock`; the Cargo FAQ now says to commit it.
- **The Reference's master branch** (a git clone, or `/nightly/reference/`) can describe a feature stable `rustc` still rejects.
- **The Unstable Book** features (`try` blocks, default field values, deref patterns) are absent from stable code.
- **The error index** shows pre-2024 syntax (`addr_of!`, and the forms in [Edition 2024](#edition-2024)): rewrite an example before using it.
- **The Command Line Applications in Rust book** was written for Rust 2018: its crate list holds up; its code (which drops `writeln!` results) is not a model.
- **Pre-2023 blog posts** recommend `lazy_static`, `once_cell`, and `async-trait`; std has `LazyLock`/`OnceLock`, and `async fn` in traits is stable since 1.75.
