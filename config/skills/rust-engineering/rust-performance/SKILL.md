---
name: rust-performance
description: "Make Rust code faster or smaller: profile, shrink types, cut allocations, tune the release build. Use when Rust is slow, uses too much memory, or a hot path needs work."
---

# Rust performance

Load the `rust-rules` skill first. For a read-only review that only names suspects, the `static-performance` skill is enough; this skill is for changing the code and proving the gain.

## Loop

Every change goes through this loop. Each step ends on its criterion.

1. **Baseline.** Pick the workload the user cares about and measure it in a release build: wall time (`hyperfine`), throughput (criterion / divan), or peak memory (`dhat-rs`, heaptrack, `/usr/bin/time -v`). *Done:* a number, the command that produced it, and the commit.
2. **Locate.** Profile the same workload: a flamegraph for CPU (`cargo flamegraph`, samply, perf), an allocation profile for memory (dhat-rs, heaptrack), and `size_of` (or nightly `-Zprint-type-sizes`) for hot types. *Done:* the hot function, allocation site, or type is named, with its share of the total.
3. **Change one thing.** Choose from the levers below, ranked by expected payoff for this hot spot. *Done:* one change, with the gate still green.
4. **Re-measure.** Run the same command as step 1. Keep the change only if the gain beats the run-to-run noise; otherwise revert it. *Done:* before → after numbers, reported with the commit.

The same `Expr` 72 → 64 B shrink in rustc measured nothing in 2023 and >10% in 2026. Re-measure every change; never carry a win over from another codebase.

## Levers

**Layout:** this is where the biggest documented memory wins come from.
- Freeze data that is never mutated: `Box<[T]>` / `Box<str>` instead of `Vec<T>` / `String`. This drops the capacity word and the spare slack.
- Box the rare large enum variant so the enum's size follows the common case (clippy `large_enum_variant`).
- Check `size_of` after shrinking a field: alignment padding can eat the saving. A byte array (`[u8; N]` with getters) is as small as `#[repr(packed)]` without its unaligned-reference hazard.
- Use `u32` / `u16` indices instead of `usize` or pointers in large collections.
- Pin hot type sizes with a `size_of` assertion test, so a regression fails CI.

**Allocation**
- `with_capacity` when the size is known. Reuse a buffer with `clear()`; `clone_from` to reuse the target's buffer.
- Inline small collections and strings: `SmallVec`, `ArrayVec`, `smol_str` / `compact_str`.
- Use an arena for many nodes that share one lifetime.
- `Cow` when most values pass through unchanged.
- Borrowing instead of owning cuts allocation count but can raise peak memory by keeping the whole source alive.

**Algorithm and data structure:** check the hot loop first. Invert the lookup (iterate the small side), and use a specialised structure such as a trie or a perfect hash only after benchmarking it against `HashMap`.

**Build**
- Release profile: the settings table in [references/techniques.md](references/techniques.md).
- PGO (`cargo pgo`) when you have a representative workload. BOLT on top of PGO.
- `-C target-cpu=native` only for binaries that never leave the machine.
- jemalloc / mimalloc in binaries, never in libraries, when RSS ratchets up from fragmentation.

Exact settings, tools, and caveats: [references/techniques.md](references/techniques.md).

## Evidence

When proposing a lever, cite the measured case it rests on from [references/case-studies.md](references/case-studies.md) (Cloudflare, rustc, Android, Oxc, …). Every entry there has a first-party source, a date, and before/after numbers. A claim without a case or a measurement of your own is a hypothesis: label it as one.
