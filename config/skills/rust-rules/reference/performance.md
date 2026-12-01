# Performance

## Loop

Every change goes through this loop; each step ends on its criterion.

1. **Baseline.** Measure the workload the user cares about in a release build: wall time (`hyperfine`), throughput (criterion / divan), or peak memory (`dhat-rs`, heaptrack, `/usr/bin/time -v`). *Done:* a number, the command that produced it, and the commit.
2. **Locate.** Profile the same workload: a flamegraph for CPU, an allocation profile for memory, `size_of` (or nightly `-Zprint-type-sizes`) for hot types. *Done:* the hot function, allocation site, or type is named, with its share of the total.
3. **Change one thing**, choosing from the levers below by expected payoff for this hot spot. *Done:* one change, Gate still green.
4. **Re-measure** with the step 1 command. Keep the change only if the gain beats run-to-run noise, measured as the `measure-design` skill's performance vetting requires (run count, spread, limiter); otherwise revert it. *Done:* before → after numbers, reported with the commit.

## Levers

- **Layout**, where the biggest documented memory wins come from: `Box<[T]>`/`Box<str>` for frozen data (drops the capacity word; `into_boxed_slice` may reallocate to drop spare capacity); box the rare large enum variant (`large_enum_variant`), at the cost of an allocation per value and scattered data; `u32`/`u16` indices instead of `usize` or pointers in large collections (store `i + 1` in `Option<NonZeroU32>`: still 4 B, no sentinel value); `ThinVec` (1 word) for often-empty vecs.
- **Check the layout, then the thresholds.** Alignment padding can eat a narrowed field: check `size_of` after any shrink, and use `[u8; N]` with getters rather than `#[repr(packed)]` and its unaligned-reference hazard. Memory scales per byte; speed follows thresholds: a 64 B cache line, and the 128 B size above which LLVM moves values with `memcpy`. Pin hot sizes: `const _: () = assert!(std::mem::size_of::<Expr>() == 64);` under `#[cfg(target_arch = "x86_64")]`.
- **Allocation:** `with_capacity` when the size is known; reuse a buffer with `clear()` (`read_line` into one `String`, not `lines()`); `clone_from`; `SmallVec`/`ArrayVec`, `smol_str` (immutable, cheap clone) or `compact_str` for small inline data; `Cow` when most values pass through unchanged; an arena (`bumpalo`, which never runs `Drop`, or a `Vec<Node>` with `u32` links, whose `clear()` is O(1) only while the nodes own nothing) for many nodes sharing one lifetime; update a uniquely owned tree in place (`&mut` + `mem::replace`, or `Rc::make_mut`) instead of rebuilding it each pass. Borrowing instead of owning cuts allocation count but can raise peak memory by keeping the whole source alive.
- **Algorithm** in the hot loop: invert the lookup (iterate the small side); CSR (offsets + one edge array) instead of `Vec<Vec<_>>` for a graph built once; write output directly instead of building an intermediate object; a trie or perfect hash only after benchmarking it against `HashMap` and `match`.
- **Iterators:** end a chain in its consumer (`.count()`, `.any()`, `.next()`), not a `.collect()` into a `Vec` read once. Borrowed deserialize: `Cow<'a, str>` with `#[serde(borrow)]`; without the attribute a `Cow` field always allocates.
- **Bounds checks:** leave them unless a profile names them; LLVM vectorizes around many (the Goose entry's `blur` in [measured-cases.md](../measured-cases.md)).
- **Build:** `[profile.release]` in [templates/Cargo.toml](../templates/Cargo.toml). `lto = false`, the default, still runs thin-local LTO; only `"off"` disables it. `panic = "abort"` if nothing uses `catch_unwind` (tests, benches, build scripts, and proc macros ignore the setting); `opt-level = "s"`/`"z"` for size; PGO when you have a representative workload, BOLT on top; `-C target-cpu=native` only for binaries that never leave the machine.
- **Dev and checks:** slow debug tests from unoptimized dependencies: `[profile.dev.package."*"] opt-level = 2`. Where silent wrapping is a bug and the code isn't `checked_*` throughout: `overflow-checks = true` in `[profile.release]`.
- **Monomorphization** (binary size, compile time): find the bloat with `cargo llvm-lines`; in a generic fn taking `impl AsRef<Path>`/`Into<String>`, convert, then call a non-generic inner fn, as `std::fs::read` does.
- **Size by crate:** `cargo bloat --release --crates`; duplicate versions: `cargo tree -d`, then `cargo tree -i <crate>@<ver>`.
- **Allocator,** in binaries only, never libraries, when RSS ratchets up from fragmentation: `tikv-jemallocator` 0.7 (gated `#[cfg(not(target_env = "msvc"))]`) or `mimalloc` 0.1 (its `secure` feature costs about 10%). Measure RSS and throughput under real load.

## Tools

Versions as of 2026-10-13; **[nightly]** needs a nightly toolchain.

| Tool | Notes |
|---|---|
| criterion 0.8 | `[[bench]] harness = false`. Use `std::hint::black_box`, not `criterion::black_box`; the book online still shows 0.3 |
| divan 0.1 | `#[divan::bench(args = […])]`; `AllocProfiler` counts allocations |
| `cargo flamegraph` | Run `cargo flamegraph --profile profiling` (below) for line info. With lld (the x86_64 Linux default since 1.90) or mold, add `-C link-arg=-Wl,--no-rosegment` or stack traces break |
| samply, perf, Cachegrind | Prefer Cachegrind's instruction counts when wall time is noisy |
| dhat-rs 0.3 | Behind a `dhat-heap` feature; one profiler at a time; `process::exit` skips its output |
| heaptrack | Linux; profile the built binary, not `cargo run` |
| Bench input setup | Outside the timed closure: criterion `iter_batched`, divan `bencher.with_inputs(..).bench_values(..)` |
| cargo-show-asm | `cargo asm --lib <path::fn>` (`--rust` interleaves source); a generic fn shows only through a `pub` `#[inline(never)]` monomorphic wrapper |
| `RUSTFLAGS=-Zprint-type-sizes` | Full layout, padding, and enum variants. **[nightly]** |

A `[profile.profiling]` with `inherits = "release"`, and `debug = "line-tables-only"` keeps line info without changing release; if release sets `strip`, add `strip = false`, or profilers get no symbols. `-C force-frame-pointers=yes` gives better stacks at a small runtime cost.

PGO with cargo-pgo 0.3: `cargo pgo build`, `cargo pgo run` (or `test`/`bench`) on a representative workload, `cargo pgo optimize`. BOLT (experimental): `cargo pgo bolt build --with-pgo`, run the `-bolt-instrumented` binary on the workload, then `cargo pgo bolt optimize --with-pgo`. If release sets `strip`, BOLT fails with linker errors: build with `CARGO_PROFILE_RELEASE_STRIP=false`. Plain rustc: `-Cprofile-generate=/abs/dir`, run, `llvm-profdata merge` (from `rustup component add llvm-tools`), `-Cprofile-use=merged.profdata`. An unrepresentative workload can make the binary slower, and `cargo install` builds get no PGO. Your own flags go in `.cargo/config.toml` under `[target.<triple>] rustflags`, which cargo-pgo combines with its own; cargo-pgo overrides `[build] rustflags`.
