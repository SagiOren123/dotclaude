# go-concurrency Anti-Patterns

Each compiles, often passes a casual test, and fails under load or `go test -race`.

## Goroutine with no way to stop (leak)

```go
func (s *Server) watch() {
	go func() {
		for {
			ev := <-s.events       // ← blocks forever if events never closes; nothing can stop this
			s.handle(ev)
		}
	}()
}
```

When `watch` returns, this goroutine lives on with no cancellation. Under repeated calls they pile up.
Give it a `ctx` and `select` on `ctx.Done()`, or close `events` and `range` over it — and join it so the
caller knows it stopped.

## Capturing the loop variable — but on the wrong Go version

```go
// On Go < 1.22 this is the classic bug: all goroutines see the final i.
for i := 0; i < n; i++ {
	go func() { use(i) }()
}
```

On **1.22+** this is correct — each iteration has its own `i`. On a **<1.22** floor it is the infamous
capture bug and needs `i := i` or `go func(i int){…}(i)`. Know your module's `go` directive; do not add
the shadow on 1.22+ (dead code) and do not omit it on an older floor.

## Sharing a field without synchronization

```go
type Counter struct{ n int }
func (c *Counter) Inc() { c.n++ }        // ← called from many goroutines: a data race

for range 100 {
	go c.Inc()
}
```

`c.n++` is read-modify-write; concurrent calls race and lose increments — and it is undefined behavior,
not merely wrong-by-a-few. Guard with a `sync.Mutex`, or use `atomic.Int64`. `go test -race` reports it
immediately.

## Closing a channel from the receiver, or twice

```go
func consume(ch chan int) {
	for v := range ch {
		if v < 0 {
			close(ch)              // ← receiver closes; a still-running sender now panics
		}
	}
}
```

Only the **sender** closes, and only once. Sending on a closed channel panics, and closing twice panics.
If multiple senders exist, coordinate their shutdown with a separate "done" channel or a `context`, and
have a single owner close the data channel after all senders have stopped.

## `time.After` inside a `select` loop

```go
for {
	select {
	case job := <-jobs:
		handle(job)
	case <-time.After(time.Second):   // ← a new timer allocated every iteration, none stopped
		checkpoint()
	}
}
```

Each loop pass allocates a fresh timer that lives until it fires — under a busy `jobs` channel this leaks
timers steadily. Create one `time.NewTimer`/`NewTicker` outside the loop, `Reset`/`Stop` it, and `defer`
the `Stop`.

## Copying a mutex

```go
type Registry struct{ mu sync.Mutex; m map[string]int }
func (r Registry) Get(k string) int {   // ← value receiver copies the mutex
	r.mu.Lock()
	defer r.mu.Unlock()
	return r.m[k]
}
```

A value receiver copies the whole struct, mutex included, so the lock protects a *copy* — no mutual
exclusion at all. Use a pointer receiver (`func (r *Registry)`), and never pass a struct-with-mutex by
value. `go vet`'s copylocks analyzer catches this.

## `context.Context` stored in a struct

```go
type Worker struct {
	ctx context.Context   // ← context is per-call, not per-object
}
```

> "Don't add a Context member to a struct type; instead add a ctx parameter to each method." — Code
> Review Comments. A stored context outlives the request it belonged to and hides the cancellation flow.
> Pass `ctx` as the first parameter of each method that needs it.
