# Goroutines and their lifetimes

Source: Effective Go, the `sync`/`golang.org/x/sync` docs, and go.dev/blog concurrency posts, verified
2026-08.

## The rule: never start a goroutine you cannot stop or join

A goroutine is cheap to start and expensive to leak. Before writing `go f()`, answer two questions:

1. **How does it stop?** A closed input channel, a cancelled `context`, or completing its work.
2. **Who waits for it?** A `WaitGroup`, an `errgroup`, or a result channel the caller reads.

If either answer is "nothing," you have a leak — a goroutine that lingers holding memory and maybe a lock
long after it is useful.

## Join with `sync.WaitGroup`

```go
var wg sync.WaitGroup
for _, u := range urls {
	wg.Add(1)                 // Add before starting
	go func() {
		defer wg.Done()       // Done inside, deferred
		fetch(u)
	}()
}
wg.Wait()                     // block until all finish
```

- `Add` before the `go`, not inside the goroutine (a race against `Wait`).
- On 1.22+ the loop variable is per-iteration, so no `u := u` needed.
- **`wg.Go(func(){ … })`** (Go 1.25) does the `Add`/`defer Done` for you — prefer it on 1.25+.

## Fan-out with errors: `errgroup`

When the goroutines can each fail and you want the first error plus cancellation of the rest, use
`golang.org/x/sync/errgroup`:

```go
g, ctx := errgroup.WithContext(ctx)
for _, u := range urls {
	g.Go(func() error {
		return fetchCtx(ctx, u)   // ctx is cancelled when any sibling errors
	})
}
if err := g.Wait(); err != nil {  // returns the first non-nil error
	return err
}
```

`errgroup.WithContext` derives a `ctx` that is cancelled as soon as any `g.Go` returns an error, so the
other goroutines observe `ctx.Done()` and unwind. Add `g.SetLimit(n)` to bound concurrency.

## Bounded worker pools

Unbounded fan-out (`go handle(job)` per job) can spawn millions of goroutines and exhaust memory or a
downstream resource. Bound it: a fixed set of workers reading one jobs channel.

```go
jobs := make(chan Job)
g, ctx := errgroup.WithContext(ctx)
for range runtime.NumCPU() {      // N workers, not one-per-job
	g.Go(func() error {
		for job := range jobs {   // drains until jobs is closed
			if err := handle(ctx, job); err != nil {
				return err
			}
		}
		return nil
	})
}
```

The producer closes `jobs` when done; the workers exit their `range`; `g.Wait()` joins them. See
`templates/worker_pool.go`.

## One-time initialization: `sync.Once`

```go
var (
	once sync.Once
	conn *DB
)
func db() *DB {
	once.Do(func() { conn = connect() })  // runs exactly once, even under concurrent callers
	return conn
}
```

`sync.OnceFunc`/`OnceValue` (1.21+) are the newer, cleaner forms. Use these instead of a
double-checked-locking hand-roll.

## Goroutine leak profile (1.27+)

Beyond `-race`, the **`goroutineleak`** profile in `runtime/pprof` (GA in 1.27) reports goroutines
permanently blocked on channels, mutexes, etc. Use it in profiling/debugging alongside `go.uber.org/goleak`
in tests — see `go-reference/references/tooling-index.md`.

## Leaks show up in tests

`go.uber.org/goleak` (or a manual goroutine count) in a test's teardown catches goroutines that outlive
the test — a cheap, high-value guard for any package that starts goroutines.
