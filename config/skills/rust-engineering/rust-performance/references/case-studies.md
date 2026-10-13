# Measured Rust optimizations

Only first-party sources: write-ups by the people who did the work. Numbers are as published. "Qualitative" means the post shows results only as graphs. Entries were checked on 2026-10-13. Add a case only if it meets the same bar: canonical URL, date, before/after numbers, and the techniques used.

## Layout and memory

### Cloudflare 1.1.1.1 DNS cache: 100 TB of RAM saved (2026-08-27)
https://blog.cloudflare.com/dns-cache-memory-optimization-1111/
- **Scale:** more than 250 billion cache entries, so every byte per entry is worth more than 250 GB fleet-wide.
- **Benchmark:** per-entry footprint 953 → 420 B (-56%). Inserts 625k → 893k/s (+43%). Lookup 828 → 670 ns (-19%).
- **Production:** ~100 TB freed. p99 RSS per instance 9.3 → 5.3 GB.
- **Techniques:**
  1. Replaced `Vec`/`String` with `Box<[T]>`/`Box<str>` for frozen data (64 B per entry; more than 15 TB alone).
  2. Merged three section lists into one list plus `u16` offsets (-28 B per entry).
  3. Packed bools into bitflags to cut padding.
  4. Made the owner name `Option<Box<Name>>`, with `None` meaning "same as the query".
  5. Boxed the large `RecordData` variant: enum 144 → 24 B.
  6. Stored record data as wire-format bytes in one `Box<[u8]>` (+13% insert, -5% lookup, from locality).
- **Caveats:** jemalloc size classes round allocations up. Boxing scatters data, and the wire-format change won back the locality.

### Cloudflare Pingora ketama ring: another 100 TB (2026-09-18)
https://blog.cloudflare.com/saving-100-tb-of-ram-with-math/ (Kevin Guthrie, Mariia Iurchenko)
- `Point { hash: u32, index: u32 }` is 8 B. Narrowing `index` to `u16` saved nothing, because alignment padded the struct back to 8 B.
- Storing it as `[u8; 6]` with `from_ne_bytes` getters cut ring memory by 25%. The authors avoided `#[repr(packed)]`.
- Also cut hashes per server by 90% from the default of 160, with no appreciable balance error.
- The ~100 TB covers the whole change set.

### rustc AST type shrinking (Nicholas Nethercote)
https://nnethercote.github.io/2023/03/24/how-to-speed-up-the-rust-compiler-in-march-2023.html (2023-03-24)
https://nnethercote.github.io/2026/07/31/how-to-speed-up-the-rust-compiler-in-july-2026.html (2026-07-31)
- **2023:** `ast::Expr` 104 → 72 B. `Vec` → `ThinVec` (1 word vs 3) on AST fields: `Item` 184 → 136, `Generics` 72 → 40. Wins under 3%, up to 6% on stress tests. An `Expr` 72 → 64 attempt measured nothing.
- **2026:** the same `Expr` 72 → 64 B, now fitting a cache line, gave >10% wall time on AST-heavy benchmarks and up to -29% cache misses.
- **2026:** a hot element 136 → 104 B plus fewer moves gave -40% wall time on the two worst crates. LLVM moves values over 128 B with `memcpy`.
- **Lesson:** gains come from crossing thresholds (a 64 B cache line, the 128 B memcpy cutoff). Re-measure; the same change can flip.

### Oxc parser performance notes (date not shown; author-reported)
https://oxc.rs/docs/learn/performance
- AST in an arena: ~20% faster, with O(1) drop. Boxing enum variants: ~10%. `u32` spans instead of `usize`: up to 5% on large files. Removing a global-lock string cache: ~30% better parallel parsing.
- Perfect-hash keyword matching gave no gain, because LLVM already compiles the `match` well.
- Pins `Statement` / `Expression` at 16 B with a size-assertion test.

### fasterthanli.me: small strings (2020-07-05)
https://fasterthanli.me/articles/small-strings-in-rust
- Parsing 1000 records, measured with a counting `#[global_allocator]`:

  | Variant | Allocations | Peak |
  |---|---|---|
  | `String` | 2017 | 82.7 KB |
  | `&str` + `#[serde(borrow)]` | 13 | 293.4 KB (whole file kept alive) |
  | `SmartString` | 19 | 73.8 KB |
  | `SmolStr` | 23 | 73.9 KB |
- Borrowing cut allocations but raised peak memory.

## Hot path and data structure

### Cloudflare trie-hard (2024-09-10)
https://blog.cloudflare.com/pingora-saving-compute-1-percent-at-a-time/ (Kevin Guthrie)
- `clear_internal_headers` went 3.65 µs → 1.53 µs by inverting the lookup (iterate the request's headers, test membership).
- A custom bit-packed trie took it to 0.93 µs.
- Production CPU share went 1.71% → 0.34%, about 500 cores.
- **Method:** criterion microbenchmarks, a predicted CPU share, then confirmation with production stack sampling.

## Build configuration

### Android Rust toolchain (2023-12-12)
https://android-developers.googleblog.com/2023/12/faster-rust-toolchains-for-android.html (Chris Wailes)
- Cumulative speedup of the optimized rustc:
  - `codegen-units=1`: 1.8%
  - + ThinLTO: 7.7%
  - + PGO: 19.8%
  - + BOLT: 24.7% (binary +10.9%)
- PGO was the largest single lever. The results are specific to that codebase.

### rust-lld default on x86_64 Linux, Rust 1.90 (2025-09-01)
https://blog.rust-lang.org/2025/09/01/rust-lld-on-1.90.0-stable/
- ripgrep debug incremental rebuild: linking 7x faster, -40% end to end. From scratch: -20%.
- Opt out with `-C linker-features=-lld`.

## Allocator and runtime

### Svix heap fragmentation (2023-04-04, qualitative)
https://www.svix.com/blog/heap-fragmentation-in-rust-applications/
- Under the system allocator, RSS stair-stepped up and never came back down. After switching to `tikv-jemallocator`, memory followed load and returned to baseline.
- Use as a pattern only (RSS ratchets up, so try jemalloc), not as a number.

### Rewrites: context, not technique
- **Cloudflare Pingora** (2022-09-14), https://blog.cloudflare.com/how-we-built-pingora-the-proxy-that-connects-cloudflare-to-the-internet/: about 70% less CPU and 67% less memory than the NGINX service at the same load, from a shared multi-threaded connection pool and no copying of headers.
- **Discord Read States** (2020-02-04, qualitative), https://discord.com/blog/why-discord-is-switching-from-go-to-rust: Go's GC spikes every ~2 minutes disappeared after the move to Rust. The LRU uses `BTreeMap` instead of `HashMap` to cut memory.
