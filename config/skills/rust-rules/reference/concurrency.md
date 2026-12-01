# Concurrency

- Shared state beyond a counter or flag: a `Mutex` or a channel. Atomics where a profile names the lock.
- Borrow locals across threads with `thread::scope`, not `Arc`.
- A channel between threads is bounded (`mpsc::sync_channel(n)`, `crossbeam_channel::bounded`): an unbounded one grows without limit when the consumer lags.
- A lock-free structure comes from a proven crate (`crossbeam`), not hand-rolled.
- Dropping a `JoinHandle` detaches the thread. A type owning a worker drops (or `take`s) the `Sender` the worker reads, then `join()`s in `Drop` or `close(self)`. Drop the original `Sender` after cloning it into workers: `for msg in rx` ends only when every `Sender` is gone.
- `Condvar::wait` sits in a `while` loop on the predicate, or use `wait_while`: wakeups can be spurious.
- `Relaxed` for a counter or flag that orders nothing else (a statistic, a stop flag read in a loop): it forms no happens-before edge.
- Publishing data through a flag or pointer: `Release` on the store, `Acquire` on the load that reads it. In a read-modify-write, `Acquire` covers only the load and `Release` only the store; `AcqRel` covers both. `compare_exchange` takes a second ordering for failure: `Acquire` when the failed load goes on to read the data.
- `SeqCst` is almost never necessary. In review, name the total order it buys; with none, it is `Acquire`/`Release`.
- Test lock-free code with `loom`, which tries every interleaving (its types swapped in under `cfg(loom)`, declared in `[lints.rust] unexpected_cfgs = { level = "warn", check-cfg = ['cfg(loom)'] }` or the Gate fails; run `RUSTFLAGS="--cfg loom" cargo test --release`), and under Miri.
