# go-concurrency Checklist

- [ ] **Every goroutine has a defined stop** — cancelled via `context`, or ends when a channel closes; none can block forever.
- [ ] **Every goroutine is joined** — `WaitGroup.Wait` or `errgroup.Wait`; no fire-and-forget that outlives its purpose.
- [ ] **`context.Context` is the first parameter, threaded down, never a struct field, never `nil`** (`context.TODO()` as a placeholder).
- [ ] **Blocking loops `select` on `ctx.Done()`** so cancellation is observed promptly.
- [ ] **`WithCancel`/`WithTimeout`/`WithDeadline` cancels are `defer`red** — `go vet` flags a lost cancel.
- [ ] **Each shared field is owned by one goroutine or guarded by a mutex on every access** — no "it's probably fine" reads.
- [ ] **The sender closes the channel, exactly once** — never the receiver; no send on a closed channel.
- [ ] **A `sync.Mutex`/`WaitGroup` is never copied after use** — passed by pointer; `go vet`'s copylocks catches copies.
- [ ] **`WaitGroup.Add` happens before the goroutine starts**, `Done` is deferred inside it.
- [ ] **No goroutine writes a map or slice another reads without synchronization** — concurrent map write panics; slice race corrupts.
- [ ] **`go test -race ./...` is green on exercised concurrent paths** — and runs in CI.
- [ ] **`time.After` in a hot `select` loop is avoided** (it leaks a timer until it fires) — use a `time.Timer` you `Stop`.
- [ ] **A retry/backoff wait is a `select` on `ctx.Done()`, not a `time.Sleep`** — so cancellation aborts a pending backoff instead of paying the full delay.
- [ ] **Exponential backoff is capped** (`maxDelay`) — `delay *= 2` unbounded grows to minutes and eventually overflows to a negative `Duration`; add jitter when many clients retry one server.
- [ ] **`ctx.Err()` is re-checked right after a retryable operation returns** — an op that fails at the same instant the context is cancelled must stop and report the cancel, not be classified as retryable and looped again.
