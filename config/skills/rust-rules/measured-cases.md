# rust-rules measured cases

First-party write-ups by the people who did the work, kept here so they need no refetch. Numbers are as published, checked 2026-10-13 unless an entry gives its own date; "qualitative" means the post shows results only as graphs. Cite one when proposing a lever; add one only with a canonical URL and the techniques, plus the date and before/after numbers wherever the post gives them. An entry marked "local, not first-party" was measured here instead; it carries its setup in place of a URL, and its benchmark source is not kept.

## Layout and memory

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

**Goose benchmark suite: the Rust rows** (2026-10-16 run, repo @335fddc), <https://github.com/aardappel/goose/blob/335fddc/bench/results.md> (Wouter van Oortmerssen). A language author's suite comparing Goose with C++ and std-only Rust; the rows below compare Rust forms with each other. Large size, whole-process ms / peak MB, rustc 1.98 `-O -C codegen-units=1`, Windows system allocator, one machine, best of 3.

| Workload | Slow form | Fast form |
|---|---|---|
| bintrees | `Box` nodes: 3,103 / 72 | `Vec` arena, `u32` links, `clear()` between trees: 235 / 32 |
| tree | `Box`: 2,778 / 1,039 | arena: 676 / 392 |
| scene | `Box` children: 2,629 / 256 | arena + child indices: 379 / 249 |
| interp | enum + `Box`: 454 / 103 | enum + arena: 88 / 57 |
| calc | `Box` + `Result`: 1,175 | arena + `Result`: 436 |
| sexp | enum + `Box` + `String`: 4,271 / 1,384 | arena + `&str`: 1,572 / 914 |
| graph BFS | `Vec<Vec<_>>`: 2,085 / 248 | CSR (offsets + one edge array): 811 / 221; index-linked adjacency was slowest, 4,441 / 160 |
| respond | build a DTO of `String`s, then render: 1,338 | write the output directly: 540 |
| strlist | `Vec<String>`: 778 / 491 | `Vec<&str>`: 325 / 231 |
| words | `HashMap<&str>` (SipHash): 2,919 / 559 | open addressing (FNV-1a): 2,084 / 676 |
| lru | `HashMap` + arena: 5,088 / 173 | open addressing + arena: 2,249 / 137 |

- `blur`: flat indexing with 10 bounds checks left ran 299 ms, checkless row slices 300.
- Rust has no layout that sizes each enum element to its own variant. Goose's variable-size enum ran `records` in 441 / 149 (clang build; 394 under MSVC) against Rust's `enum + String` at 892 / 593. The nearest Rust form is the local port below, the same idea as technique 6 of the Cloudflare DNS cache entry.
- **Caveats:** the author's own suite, with no third-party check found as of 2026-11-05. Malloc-bound rows moved by up to 23% between back-to-back runs; differences under ~10% are noise (~15% for `lru` and linked `graph`). The open-addressing rows change the hash and the table together.

**Goose `records` ported to Rust: events as bytes** (local, not first-party; 2026-11-05, Linux, rustc 1.101 nightly `-O -C codegen-units=1 --edition 2024`, hyperfine 10 runs). `records` at N=16M with each event appended to one `Vec<u8>` as a tag byte plus its own payload, `Say` text inline. Same checksums as the Goose suite's Rust `enum` row.
- `enum + String` 797 ms / 614 MB → packed bytes 615 / 145; + `with_capacity` 542; + slice-pattern decode (`[MOVE, a, b, c, d, .., rest @ ..]`, one length check per element) 506 / 145. Total 1.58x faster, 4.2x less memory.
- Building got 2x faster (no per-`Say` allocation or drop); the 4 scan passes ran level with the `enum` row's until the slice-pattern decode. About 60M branch misses in every variant, one per element per pass, from the random tag: the tag dispatch, not the layout, limits the scan.
- The steps chain separate runs whose `enum` baselines were 797 and 790 ms. `with_capacity` on the `enum` row changed nothing (790 → 779, within noise).

**Perceus-style reuse: update a uniquely owned tree in place** (local, not first-party; 2026-11-05, Linux, rustc 1.101 nightly `--edition 2024 -O -C codegen-units=1`, hyperfine 10 runs). Koka and Lean 4 reuse a node in place when its refcount is 1; in Rust it is explicit (`Rc::make_mut`, or `&mut` + `mem::replace`). Workload: a 2M-node expression tree (depth 20), 20 passes that swap `Add`↔`Mul`, mirror children and rewrite leaves, eval after each pass; whole process, same checksum in every variant.

| Variant | ms | peak MB |
|---|---|---|
| `Rc` rebuild per pass | 2,594 | 194 |
| `Rc::make_mut` + `mem::replace`, in place | 944 | 98 |
| `Box` rebuild per pass | 2,192 | 130 |
| `Box` in place via `&mut` + `mem::replace` | 758 | 66 |
| `make_mut` with the previous version kept alive (every node shared) | 2,338 | 194 |
| `Box` deep `clone` of the previous version, then in place | 2,472 | 130 |

- In place beats rebuild 2.75x (`Rc`) and 2.9x (`Box`); rebuild runs about 5x the instructions, nearly all allocation and free.
- Reuse with `Rc` still beats rebuild with `Box` 2.3x: avoiding allocation outweighs the choice of pointer. `Rc` in place is 1.25x slower than `Box` in place (40 B vs 24 B nodes).
- When every node is shared, `make_mut` copies each one and falls to about `Rc` rebuild cost, and no worse. With `Box`, cloning first costs more than rebuilding (2,472 vs 2,192). The gain needs unique ownership.

## Hot path and data structure

**Cloudflare trie-hard** (2024-09-10), <https://blog.cloudflare.com/pingora-saving-compute-1-percent-at-a-time/> (Kevin Guthrie)
- `clear_internal_headers` went 3.65 µs → 1.53 µs by inverting the lookup (iterate the request's headers, test membership); a custom bit-packed trie took it to 0.93 µs.
- Production CPU share went 1.71% → 0.34%, about 500 cores.
- **Method:** criterion microbenchmarks, a predicted CPU share, then confirmation with production stack sampling.

## Build configuration

**Android Rust toolchain** (2023-12-12), <https://android-developers.googleblog.com/2023/12/faster-rust-toolchains-for-android.html> (Chris Wailes). Cumulative speedup of the optimized rustc: `codegen-units=1` 1.8%; + ThinLTO 7.7%; + PGO 19.8%; + BOLT 24.7% (binary +10.9%). PGO was the largest single lever; the results are specific to that codebase.

**rust-lld default on x86_64 Linux, Rust 1.90** (2025-09-01), <https://blog.rust-lang.org/2025/09/01/rust-lld-on-1.90.0-stable/>: ripgrep debug incremental rebuild linking 7x faster, -40% end to end; from scratch -20%. Opt out with `-C linker-features=-lld`.

## Allocator and runtime

**Svix heap fragmentation** (2023-04-04, qualitative), <https://www.svix.com/blog/heap-fragmentation-in-rust-applications/>: under the system allocator, RSS stair-stepped up and never came back down; after switching to `tikv-jemallocator`, memory followed load and returned to baseline. Use it as a pattern (RSS ratchets up, so try jemalloc), not as a number.

**Rewrites: context, not technique.**
- **Cloudflare Pingora** (2022-09-14), <https://blog.cloudflare.com/how-we-built-pingora-the-proxy-that-connects-cloudflare-to-the-internet/>: about 70% less CPU and 67% less memory than the NGINX service at the same load, from a shared multi-threaded connection pool and no copying of headers.
- **Discord Read States** (2020-02-04, qualitative), <https://discord.com/blog/why-discord-is-switching-from-go-to-rust>: Go's GC spikes every ~2 minutes disappeared after the move to Rust. The LRU uses `BTreeMap` instead of `HashMap` to cut memory.
