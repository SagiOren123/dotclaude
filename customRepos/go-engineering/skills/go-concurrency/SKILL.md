---
name: go-concurrency
description: Write Go concurrency that a race detector and a reviewer both pass — every goroutine has a known lifetime and a way to stop, context carries cancellation, shared state is owned by one goroutine or guarded by a mutex, and channels signal ownership. Use when asked to add goroutines, use channels or select, thread a context, coordinate with sync primitives, fix a deadlock or goroutine leak, or resolve a data race.
---

# Go Concurrency

Produces concurrent code that survives `go test -race`: no goroutine is started without a way to stop it,
`context.Context` is the cancellation signal threaded from the top, every shared field is either owned by
one goroutine or held under a mutex on every access, and channels carry both data and the signal that
there is no more.

The rules are in `~/gitClones/dotclaude/customRepos/go-engineering/CLAUDE.md`. The authority is
`~/gitClones/dotclaude/customRepos/go-engineering/skills/go-reference/`. This skill is how to apply them.

## Start here

1. **Every goroutine has a known lifetime and a way to stop.** Never start one you cannot join
   (`sync.WaitGroup`/`errgroup`) or cancel (`context`). A goroutine blocked forever on a channel is a
   leak. `references/goroutines-and-lifetimes.md`.
2. **`context.Context` is the stop signal — first parameter, threaded down, selected on.** Take `ctx`
   first, pass it through, `select` on `ctx.Done()` in any loop that could block. Never store it in a
   struct; never pass `nil`. `references/context-and-sync.md`.
3. **Share by communicating, or guard with a mutex — pick one per piece of state.** A field touched by
   more than one goroutine is either owned by a single goroutine (reached via channels) or protected by a
   `sync.Mutex` on *every* access. `references/channels-and-select.md`, `references/context-and-sync.md`.
4. **The sender closes the channel, never the receiver; a closed channel signals "no more."**
   `range` over a channel drains until close; `v, ok := <-ch` detects it. Closing a channel twice, or
   sending on a closed one, panics. `references/channels-and-select.md`.
5. **`go test -race` is the arbiter.** A data race is undefined behavior, not a style note. If the race
   detector is quiet on well-exercised concurrent paths, the design holds. `references/context-and-sync.md`.
6. **Check `anti-patterns.md`**, then run `checklist.md`. `templates/worker_pool.go` is a bounded-pool
   starting point.

## The decisions this skill exists to get right

| Question | Answer | Where |
|---|---|---|
| How does this goroutine stop? | `context` cancel, or a closed channel; and it's joined | `references/goroutines-and-lifetimes.md` |
| Channel or mutex for this state? | Channel if ownership moves; mutex if it's shared in place | `references/context-and-sync.md` |
| Who closes the channel? | The sender, exactly once | `references/channels-and-select.md` |
| Where does `ctx` live? | First param, threaded down — never a struct field | `references/context-and-sync.md` |
| How do I fan out N workers and collect errors? | `errgroup` with a derived `ctx` | `references/goroutines-and-lifetimes.md` |
| Is this correct? | `go test -race ./...` on the concurrent paths | `references/context-and-sync.md` |

## References

| File | Covers |
|---|---|
| `references/goroutines-and-lifetimes.md` | Starting/joining goroutines, `WaitGroup`, `errgroup`, leaks, worker pools, `sync.Once` |
| `references/channels-and-select.md` | Buffered vs unbuffered, close semantics, `range`, `select`, timeouts, nil-channel tricks |
| `references/context-and-sync.md` | `context` propagation/cancellation, retry/backoff loops (cancel-aware, capped), `Mutex`/`RWMutex`, atomics, `sync.Map`, the race detector |

## Verify

`go test -race ./...` clean, and the lifetime is obvious:

```go
// context stop signal, bounded workers, WaitGroup join — the shape that passes -race:
func process(ctx context.Context, jobs <-chan Job) error {
	g, ctx := errgroup.WithContext(ctx)
	for range runtime.NumCPU() {
		g.Go(func() error {
			for {
				select {
				case <-ctx.Done():
					return ctx.Err()          // stops on cancel
				case job, ok := <-jobs:
					if !ok {
						return nil            // stops when jobs is drained
					}
					if err := handle(job); err != nil {
						return err            // errgroup cancels ctx, siblings unwind
					}
				}
			}
		})
	}
	return g.Wait()
}
```

Run `go test -race ./...`. A leaked goroutine, an unsynchronized field, a double-close, or a lost cancel
shows up under the race detector or `go vet` — that is the test.
