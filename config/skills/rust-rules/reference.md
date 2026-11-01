# rust-rules reference

Unsafe and FFI and Performance hold rules SKILL.md only points to.

## Edition 2024

Source: the Edition Guide, <https://doc.rust-lang.org/edition-guide/rust-2024/>. Training data is mostly 2021-era code.

Most 2024 changes are errors (or warnings that `-D warnings` fails) the Gate surfaces on the first build; `cargo fix --edition` migrates old code. Write `unsafe extern "C" { … }`, `#[unsafe(no_mangle)]` and the other unsafe attributes, an `unsafe {}` block around each unsafe operation inside an `unsafe fn`, `r#gen` for an identifier named `gen`, `r#"…"#` for a raw string, and, in `Cargo.toml`, `[package]` and hyphenated keys (`dev-dependencies`, `default-features`). Never reference a `static mut` (use atomics, `Mutex`, or `LazyLock`), and in a pattern that already binds by reference, drop the `ref`/`mut`/`&` (`Some(x)` on a `&Option<u8>`) or write the whole pattern explicitly (`&Some(x)`), never `Some(&x)`. Never-type fallback is now `!`: where inference used to pick `()`, annotate it (`f::<()>()?`).

These compile, but behave or read differently:

| Change | Write this |
|---|---|
| `let` chains in `if` / `while` | `if let Some(x) = a && x > 0 { … }`, not nested `if let` |
| RPIT captures every in-scope lifetime | Drop the `Captures` / `+ '_` tricks; narrow with `impl Trait + use<'a, T>` |
| `if let` scrutinee temporaries drop before `else` | A lock guard in the scrutinee is released before the `else` branch runs |
| Tail-expression temporaries drop before locals | Fixes old borrow errors at block ends; write the tail expression directly, without a workaround for them |
| `expr` macro fragment also matches `const {}` and `_` | Use `expr_2021` where a macro relied on the old match |
| `Box<[T]>` implements `IntoIterator` by value | `boxed.into_iter()` yields `T`, not `&T` |
| `resolver = "3"` implied by the package edition | Resolution respects `rust-version`. A virtual workspace has no edition: set `resolver = "3"` in its `[workspace]`, or it falls back to `"1"` with a warning |
| A member's `default-features = false` overrides the inherited workspace dependency (Rust 1.99+) | Turn default features off in the member. Older cargo rejects it: below `rust-version = "1.99"`, set it in `[workspace.dependencies]` instead |
| Doctests merged into one binary | Each still runs in its own process, but line numbers shift: mark a doctest that checks `line!()` or `Location::caller()` `standalone_crate` |

## Unsafe and FFI

Sources: the Rustonomicon, the Reference (`behavior-considered-undefined`, `items/external-blocks`, `type-layout`), the Cargo book (`build-scripts`). The Reference wins where they disagree.

### Encapsulation

- **Sound** means no safe caller can cause undefined behaviour, whatever it passes, not only for the inputs today's callers pass.
- An invariant the `unsafe` code relies on (a length, a non-null pointer, an initialised range) lives in a private field of a type in one small module: privacy is the only boundary that holds.
- Wrap each raw `extern` fn in a safe fn that checks its preconditions, and export only the wrapper. A foreign resource gets a wrapper type whose `Drop` frees it.
- Never trust caller-supplied generic code: a user's `Ord`, `Hash`, or closure may be wrong, and the module must stay sound anyway.

### Panic and leak safety

- Unsafe code that calls caller code (`clone`, `Ord::cmp`, a closure) while its state is transiently invalid stays sound if that call panics: set `len` after the loop, or hold a drop guard that restores the invariant.
- `mem::forget` is safe, so a destructor may never run. Soundness never depends on `Drop`; make the state safe up front (a draining `Vec` sets its length to 0 first).

### The C boundary

- Every type that crosses is `#[repr(C)]` (or `#[repr(transparent)]` over a C type). `repr(Rust)` layout is unspecified: never transmute or reinterpret it.
- A C enum arrives as an integer: model it as `c_int` plus `const`s, or a `#[repr(transparent)]` newtype. A Rust enum receiving an out-of-range value is undefined behaviour.
- A panic that reaches an `extern "C"` fn aborts the process, even when the caller wrapped the call in `catch_unwind`. Wrap the body in `std::panic::catch_unwind` inside the exported fn and return an error code; use `"C-unwind"` only when unwinding must cross.
- An opaque C struct is `#[repr(C)] pub struct Foo { _data: (), _marker: PhantomData<(*mut u8, PhantomPinned)> }`, used only behind pointers. A nullable C fn pointer from C is `Option<unsafe extern "C" fn(..)>`; a safe `extern "C" fn` only for a Rust fn you pass to C.
- Strings: `c"…"` literals for constants (`&'static CStr`), `CString` to build one, `CStr::from_ptr` to borrow one. Bound any reference made from a raw pointer by the wrapper fn's signature; an unbounded lifetime outlives the data.
- In `unsafe extern "C" { … }`, mark an item `safe fn` only when the C function is sound for every argument value.
- Prefer `bindgen` / `cbindgen` over hand-written declarations for a real header.
- Build bundled C with the `cc` crate in `build.rs`. Print `cargo::rerun-if-changed=` for each input (without one, any change in the package reruns the script), write only under `OUT_DIR`, and read the target from `CARGO_CFG_TARGET_*`: `cfg!` in a build script describes the host.

### Memory and layout

- Never create a reference to uninitialised or unaligned data: `MaybeUninit<T>`, `&raw const` / `&raw mut` for a field pointer, `ptr::read_unaligned` for a packed field.
- `&T` to `&mut T` by transmute or cast is always undefined behaviour: shared mutation goes through `UnsafeCell` (or `Cell`, `RefCell`, `Mutex`).
- An owning raw pointer is `NonNull<T>` plus `PhantomData<T>`; `unsafe impl Send/Sync` carries the `where T: Send` (or `Sync`) bounds the owned `T` would need, and a `// SAFETY:` comment.

### Test

Run the tests under Miri: `cargo +nightly miri test`. It catches undefined behaviour ordinary tests pass (aliasing, uninitialised reads, out-of-bounds pointer arithmetic). By default it does not run foreign C code, so test the Rust side of the boundary with a Rust fake.

## Performance

### Loop

Every change goes through this loop; each step ends on its criterion.

1. **Baseline.** Measure the workload the user cares about in a release build: wall time (`hyperfine`), throughput (criterion / divan), or peak memory (`dhat-rs`, heaptrack, `/usr/bin/time -v`). *Done:* a number, the command that produced it, and the commit.
2. **Locate.** Profile the same workload: a flamegraph for CPU, an allocation profile for memory, `size_of` (or nightly `-Zprint-type-sizes`) for hot types. *Done:* the hot function, allocation site, or type is named, with its share of the total.
3. **Change one thing**, choosing from the levers below by expected payoff for this hot spot. *Done:* one change, Gate still green.
4. **Re-measure** with the step 1 command. Keep the change only if the gain beats run-to-run noise; otherwise revert it. *Done:* before → after numbers, reported with the commit.

### Levers

- **Layout**, where the biggest documented memory wins come from: `Box<[T]>`/`Box<str>` for frozen data (drops the capacity word; `into_boxed_slice` may reallocate to drop spare capacity); box the rare large enum variant (`large_enum_variant`), at the cost of an allocation per value and scattered data; `u32`/`u16` indices instead of `usize` or pointers in large collections; `ThinVec` (1 word) for often-empty vecs.
- **Check the layout, then the thresholds.** Alignment padding can eat a narrowed field: check `size_of` after any shrink, and use `[u8; N]` with getters rather than `#[repr(packed)]` and its unaligned-reference hazard. Memory scales per byte; speed follows thresholds: a 64 B cache line, and the 128 B size above which LLVM moves values with `memcpy`. Pin hot sizes: `const _: () = assert!(std::mem::size_of::<Expr>() == 64);` under `#[cfg(target_arch = "x86_64")]`.
- **Allocation:** `with_capacity` when the size is known; reuse a buffer with `clear()` (`read_line` into one `String`, not `lines()`); `clone_from`; `SmallVec`/`ArrayVec`, `smol_str` (immutable, cheap clone) or `compact_str` for small inline data; `Cow` when most values pass through unchanged; an arena (`bumpalo`) for many nodes sharing one lifetime. Borrowing instead of owning cuts allocation count but can raise peak memory by keeping the whole source alive.
- **Algorithm** in the hot loop: invert the lookup (iterate the small side); a trie or perfect hash only after benchmarking it against `HashMap` and `match`.
- **Build:** the template's release profile (`lto = true`, `codegen-units = 1`, `strip = true`). `lto = false`, the default, still runs thin-local LTO; only `"off"` disables it. `panic = "abort"` if nothing uses `catch_unwind` (tests, benches, build scripts, and proc macros ignore the setting); `opt-level = "s"`/`"z"` for size; PGO when you have a representative workload, BOLT on top; `-C target-cpu=native` only for binaries that never leave the machine.
- **Allocator,** in binaries only, never libraries, when RSS ratchets up from fragmentation: `tikv-jemallocator` 0.7 (gated `#[cfg(not(target_env = "msvc"))]`) or `mimalloc` 0.1 (its `secure` feature costs about 10%). Measure RSS and throughput under real load.

### Tools

Versions as of 2026-10-13; **[nightly]** needs a nightly toolchain.

| Tool | Notes |
|---|---|
| criterion 0.8 | `[[bench]] harness = false`. Use `std::hint::black_box`, not `criterion::black_box`; the book online still shows 0.3 |
| divan 0.1 | `#[divan::bench(args = […])]`; `AllocProfiler` counts allocations |
| `cargo flamegraph` | Builds `--release` by default, which the template strips: run `cargo flamegraph --profile profiling` (below). With lld (the x86_64 Linux default since 1.90) or mold, add `-C link-arg=-Wl,--no-rosegment` or stack traces break |
| samply, perf, Cachegrind | Prefer Cachegrind's instruction counts when wall time is noisy |
| dhat-rs 0.3 | Behind a `dhat-heap` feature; one profiler at a time; `process::exit` skips its output |
| heaptrack | Linux; profile the built binary, not `cargo run` |
| `RUSTFLAGS=-Zprint-type-sizes` | Full layout, padding, and enum variants. **[nightly]** |

A `[profile.profiling]` with `inherits = "release"`, `debug = "line-tables-only"`, and `strip = false` keeps line info and symbols without changing release; without `strip = false` it inherits the template's `strip = true` and profilers get no symbols. `-C force-frame-pointers=yes` gives better stacks at a small runtime cost.

PGO with cargo-pgo 0.3: `cargo pgo build`, `cargo pgo run` (or `test`/`bench`) on a representative workload, `cargo pgo optimize`. BOLT (experimental): `cargo pgo bolt build --with-pgo`, run the `-bolt-instrumented` binary on the workload, then `cargo pgo bolt optimize --with-pgo`. Never strip before BOLT (it fails with linker errors): the template's release sets `strip = true`, so build with `CARGO_PROFILE_RELEASE_STRIP=false`. Plain rustc: `-Cprofile-generate=/abs/dir`, run, `llvm-profdata merge` (from `rustup component add llvm-tools-preview`), `-Cprofile-use=merged.profdata`. An unrepresentative workload can make the binary slower, and `cargo install` builds get no PGO.

### Measured cases

First-party write-ups by the people who did the work, kept here so they need no refetch. Numbers are as published, checked 2026-10-13; "qualitative" means the post shows results only as graphs. Cite one when proposing a lever; add one only with a canonical URL and the techniques, plus the date and before/after numbers wherever the post gives them.

#### Layout and memory

**Cloudflare 1.1.1.1 DNS cache: 100 TB of RAM saved** (2026-08-27), <https://blog.cloudflare.com/dns-cache-memory-optimization-1111/>
- **Scale:** more than 250 billion cache entries, so every byte per entry is worth more than 250 GB fleet-wide.
- **Benchmark:** per-entry footprint 953 → 420 B (-56%). Inserts 625k → 893k/s (+43%). Lookup 828 → 670 ns (-19%).
- **Production:** ~100 TB freed. p99 RSS per instance 9.3 → 5.3 GB.
- **Techniques:**
  1. `Vec`/`String` replaced with `Box<[T]>`/`Box<str>` for frozen data (64 B per entry; more than 15 TB alone).
  2. Three section lists merged into one list plus `u16` offsets (-28 B per entry).
  3. Bools packed into bitflags to cut padding.
  4. The owner name made `Option<Box<Name>>`, with `None` meaning "same as the query".
  5. The large `RecordData` variant boxed: enum 144 → 24 B.
  6. Record data stored as wire-format bytes in one `Box<[u8]>` (+13% insert, -5% lookup, from locality).
- **Caveats:** boxing costs an allocation per record, which jemalloc size classes round up, and scatters data; the wire-format change won the locality back.

**Cloudflare Pingora ketama ring: another 100 TB** (2026-09-18), <https://blog.cloudflare.com/saving-100-tb-of-ram-with-math/> (Kevin Guthrie, Mariia Iurchenko)
- `Point { hash: u32, index: u32 }` is 8 B. Narrowing `index` to `u16` saved nothing, because alignment padded the struct back to 8 B.
- Storing it as `[u8; 6]` with `from_ne_bytes` getters cut ring memory by 25%. The authors avoided `#[repr(packed)]`.
- Hashes per server cut by 90% from the default of 160, with no appreciable balance error.
- The ~100 TB covers the whole change set.

**rustc AST type shrinking** (Nicholas Nethercote), <https://nnethercote.github.io/2023/03/24/how-to-speed-up-the-rust-compiler-in-march-2023.html> (2023-03-24), <https://nnethercote.github.io/2026/07/31/how-to-speed-up-the-rust-compiler-in-july-2026.html> (2026-07-31)
- **2023:** `ast::Expr` 104 → 72 B. `Vec` → `ThinVec` (1 word vs 3) on AST fields: `Item` 184 → 136, `Generics` 72 → 40. Wins under 3%, up to 6% on stress tests. An `Expr` 72 → 64 attempt measured nothing.
- **2026:** the same `Expr` 72 → 64 B, now fitting a cache line, cut wall time on a small number of AST-heavy benchmarks, some by more than 10%, and their cache misses by up to 29%.
- **2026:** two crates spent almost half their time in `memcpy` on a hot 136 B element (LLVM moves values over 128 B with `memcpy`). Avoiding 2/3 of the moves and shrinking the element to 104 B cut their wall time by 40%.
- **Lesson:** speed gains come from crossing thresholds (a 64 B cache line, the 128 B memcpy cutoff). Re-measure; the same change can flip.

**Oxc parser performance notes** (date not shown; author-reported), <https://oxc.rs/docs/learn/performance>
- AST in an arena: ~20% faster, with O(1) drop. Boxing enum variants: ~10%. `u32` spans instead of `usize`: up to 5% on large files. Removing a global-lock string cache: ~30% better parallel parsing.
- Perfect-hash keyword matching gave no gain, because LLVM already compiles the `match` well.
- Pins `Statement` / `Expression` at 16 B with a size-assertion test.

**fasterthanli.me: small strings** (2020-07-05), <https://fasterthanli.me/articles/small-strings-in-rust>. Parsing 1000 records, measured with a counting `#[global_allocator]`:

| Variant | Allocations | Peak |
|---|---|---|
| `String` | 2017 | 82.7 KB |
| `&str` + `#[serde(borrow)]` | 13 | 293.4 KB (whole file kept alive) |
| `SmartString` | 19 | 73.8 KB |
| `SmolStr` | 23 | 73.9 KB |

Borrowing cut allocations but raised peak memory.

#### Hot path and data structure

**Cloudflare trie-hard** (2024-09-10), <https://blog.cloudflare.com/pingora-saving-compute-1-percent-at-a-time/> (Kevin Guthrie)
- `clear_internal_headers` went 3.65 µs → 1.53 µs by inverting the lookup (iterate the request's headers, test membership); a custom bit-packed trie took it to 0.93 µs.
- Production CPU share went 1.71% → 0.34%, about 500 cores.
- **Method:** criterion microbenchmarks, a predicted CPU share, then confirmation with production stack sampling.

#### Build configuration

**Android Rust toolchain** (2023-12-12), <https://android-developers.googleblog.com/2023/12/faster-rust-toolchains-for-android.html> (Chris Wailes). Cumulative speedup of the optimized rustc: `codegen-units=1` 1.8%; + ThinLTO 7.7%; + PGO 19.8%; + BOLT 24.7% (binary +10.9%). PGO was the largest single lever; the results are specific to that codebase.

**rust-lld default on x86_64 Linux, Rust 1.90** (2025-09-01), <https://blog.rust-lang.org/2025/09/01/rust-lld-on-1.90.0-stable/>: ripgrep debug incremental rebuild linking 7x faster, -40% end to end; from scratch -20%. Opt out with `-C linker-features=-lld`.

#### Allocator and runtime

**Svix heap fragmentation** (2023-04-04, qualitative), <https://www.svix.com/blog/heap-fragmentation-in-rust-applications/>: under the system allocator, RSS stair-stepped up and never came back down; after switching to `tikv-jemallocator`, memory followed load and returned to baseline. Use it as a pattern (RSS ratchets up, so try jemalloc), not as a number.

**Rewrites: context, not technique.**
- **Cloudflare Pingora** (2022-09-14), <https://blog.cloudflare.com/how-we-built-pingora-the-proxy-that-connects-cloudflare-to-the-internet/>: about 70% less CPU and 67% less memory than the NGINX service at the same load, from a shared multi-threaded connection pool and no copying of headers.
- **Discord Read States** (2020-02-04, qualitative), <https://discord.com/blog/why-discord-is-switching-from-go-to-rust>: Go's GC spikes every ~2 minutes disappeared after the move to Rust. The LRU uses `BTreeMap` instead of `HashMap` to cut memory.

## Sources

Prefer these over memory when a detail matters; the newer stable source wins on conflict.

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
| Performance techniques | The Rust Performance Book, <https://nnethercote.github.io/perf-book/>; its main points are in [Performance](#performance) |

Known stale spots:

- **API Guidelines** (<https://rust-lang.github.io/api-guidelines/>) predate 2021: they name `error-chain` and `try!`, say "object-safe" (now "dyn-compatible"), and say to implement `Copy` eagerly.
- **microsoft/RustTraining** (@278f1d7) still shows `edition = "2021"` and says libraries should not commit `Cargo.lock`; the Cargo FAQ now says to commit it.
- **The Reference's master branch** (a git clone, or `/nightly/reference/`) can describe a feature stable `rustc` still rejects: in 2026-10 it shows `Result<u32, !>`, which 1.99 rejects with E0658.
- **The Unstable Book** features (`try` blocks, default field values, deref patterns) are absent from stable code.
- **The error index** shows pre-2024 syntax (`extern "C" {` without `unsafe`, bare `#[no_mangle]`, `addr_of!`): rewrite before using an example.
- **The Command Line Applications in Rust book** was written for Rust 2018: its crate list holds up; its code (which drops `writeln!` results) is not a model.
- **Pre-2023 blog posts** recommend `lazy_static`, `once_cell`, and `async-trait`; std has `LazyLock`/`OnceLock`, and `async fn` in traits is stable since 1.75.
