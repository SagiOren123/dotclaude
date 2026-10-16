# Techniques: settings, tools, caveats

Sources:
- Rust Performance Book (https://nnethercote.github.io/perf-book/), cited as "perf book".
- Cargo profiles: https://doc.rust-lang.org/cargo/reference/profiles.html
- Crate docs on docs.rs.

Crate versions are as of 2026-10-13. Items marked **[nightly]** need a nightly toolchain.

## Measure

| Tool | Use for | Notes |
|---|---|---|
| `hyperfine` | Wall time of a whole program | Warm up and compare runs side by side |
| criterion 0.8 | Statistical microbenchmarks; reports the change vs the last run | `[[bench]] harness = false`. Use `std::hint::black_box`, not `criterion::black_box`. The book online still shows 0.3 |
| divan 0.1 | Lighter bench harness | `#[divan::bench(args = […])]`; `AllocProfiler` counts allocations |
| `cargo flamegraph` | CPU profile | Builds the release profile, and needs debug info and symbols: `--profile profiling` (below), or `CARGO_PROFILE_RELEASE_DEBUG=true CARGO_PROFILE_RELEASE_STRIP=false`. On Linux with lld (the default linker since Rust 1.90) or mold, add `-C link-arg=-Wl,--no-rosegment` or stack traces break |
| samply, perf, Cachegrind | CPU profile; Cachegrind gives low-noise instruction counts | Prefer instruction counts when wall time is noisy |
| dhat-rs 0.3 | Allocation sites, peak heap, heap-usage tests | Behind a `dhat-heap` feature. One profiler at a time; `process::exit` skips its output |
| heaptrack | Every allocation with its stack: peak, leaks, temporaries | Linux. Profile the built binary, not `cargo run` |
| `std::mem::size_of::<T>()` | Size of one type | Stable |
| `RUSTFLAGS=-Zprint-type-sizes` | Full layout, padding, and enum variants | **[nightly]** |

Perf book: real workloads beat microbenchmarks, and "mediocre benchmarking is far better than no benchmarking."

Add a `[profile.profiling]` with `inherits = "release"`, `debug = "line-tables-only"`, and `strip = false`, so profiling builds keep line info and symbols without changing release. Without `strip = false` it inherits a release `strip = true`, and profilers get no symbols.

## Release profile

| Setting | Effect | Cost |
|---|---|---|
| `lto = "thin"` or `true` (fat) | Cross-crate inlining. Perf book: 10–20% or more | Compile time. `false` (the default) is thin-local; `"off"` disables LTO entirely |
| `codegen-units = 1` | Better optimization, smaller binary (Android: 1.8% faster) | Slower codegen (default is 16) |
| `panic = "abort"` | Smaller and slightly faster | No `catch_unwind`. Tests and build scripts ignore it |
| `opt-level = "s"` / `"z"` | Smaller binary | May be slower |
| `strip = true` | Smaller binary | Worse backtraces. Never strip before BOLT |
| `-C target-cpu=native` | Uses local CPU features | The binary may not run on other CPUs |
| `-C force-frame-pointers=yes` | Better profiler stacks | Small runtime cost |

## PGO and BOLT

- **cargo-pgo 0.3:**
  1. `cargo pgo build`
  2. `cargo pgo run` (or `test` / `bench`) with a representative workload
  3. `cargo pgo optimize`
- BOLT: `cargo pgo bolt build --with-pgo`. It's experimental.
- Plain rustc: `-Cprofile-generate=/abs/dir`, run, `llvm-profdata merge`, then `-Cprofile-use=merged.profdata`. Get `llvm-profdata` from `rustup component add llvm-tools-preview`. Reference: https://doc.rust-lang.org/rustc/profile-guided-optimization.html
- An unrepresentative training workload can make the binary slower. PGO doesn't apply to binaries installed with `cargo install`.

## Type layout

- **Field order:** Rust reorders fields (unless `#[repr(C)]`), but alignment still pads the struct. Check `size_of` after any shrink.
- **Large rare enum variant:** box it, e.g. `Big(Box<Payload>)`. Clippy `large_enum_variant` flags these.
- **Frozen collections:** `Vec::into_boxed_slice` and `String::into_boxed_str` give 2 words instead of 3, but may reallocate to drop spare capacity. Collecting an exact-size iterator into `Box<[T]>` avoids the copy.
- **Often-empty vecs:** `thin_vec::ThinVec` is 1 word, with length and capacity stored on the heap.
- **Regression guard:** `const _: () = assert!(std::mem::size_of::<Expr>() == 64);` under `#[cfg(target_arch = "x86_64")]`.
- **The 128 B line:** LLVM moves values over 128 B with `memcpy`. Hot types under that size are cheaper to move.

## Heap allocation

- `with_capacity` / `reserve` when the size is known. `shrink_to_fit` may reallocate.
- **`SmallVec<[T; N]>`:** inline up to N, then spills to the heap. Ordinary ops are slightly slower than `Vec`.
- **`ArrayVec` / `ArrayString`:** fixed capacity, no heap. `push` panics when full; `try_push` returns an error.
- **Small strings:**
  - `smol_str`: immutable, cheap clone.
  - `compact_str` / `smartstring`: mutable, about 24 B inline.
- **`Cow<'_, T>`:** borrows by default and clones only on `to_mut`.
- **Reuse buffers:** `clear()` and refill; `read_line` into one `String` instead of `lines()`; `clone_from` reuses the target's allocation.
- **No allocation for constants:** use `&'static str`, not `format!`, when nothing varies.
- **Arenas** (`bumpalo`) for many nodes that share one lifetime.

## Global allocator

- The default is the system allocator. Set one only in a binary, never in a library.
- **jemalloc:** `tikv-jemallocator` 0.7, gated with `#[cfg(not(target_env = "msvc"))]`.
- **mimalloc:** `mimalloc` 0.1. Its `secure` feature costs about 10%.
- Gains vary by program and platform, so measure RSS and throughput under real load (case: Svix).

## Linker

- `rust-lld` is the default on `x86_64-unknown-linux-gnu` since 1.90.
- Elsewhere, try `-C link-arg=-fuse-ld=lld` or mold for faster dev builds.
