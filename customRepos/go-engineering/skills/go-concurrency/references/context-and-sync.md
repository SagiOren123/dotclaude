# context, sync primitives, and the race detector

Source: the `context`/`sync`/`sync/atomic` docs, Code Review Comments, and the race detector guide
(go.dev/doc/articles/race_detector), verified 2026-07.

## context.Context — the cancellation and deadline carrier

- **First parameter, always `ctx`.** "Most functions that use a Context should accept it as their first
  parameter" — `func F(ctx context.Context, arg T)`.
- **Never a struct field.** It flows down the call tree per request; storing it outlives the request and
  hides the cancellation path.
- **Never `nil`.** Use `context.TODO()` where you do not yet have one to thread; `context.Background()`
  at the true top (the `main`, the request entry).
- **Derive to add cancellation/deadline, and always `defer cancel()`:**

```go
ctx, cancel := context.WithTimeout(ctx, 3*time.Second)
defer cancel()                       // release resources even if we return early; go vet flags a miss
resp, err := doRequest(ctx, req)
```

- **Observe cancellation** by selecting on `ctx.Done()` in any loop that could block; `ctx.Err()` says
  why (`context.Canceled` or `context.DeadlineExceeded`).
- **Request values** (`context.WithValue`) are for request-scoped data that crosses API boundaries (a
  trace ID) — not for passing optional function arguments. Use a typed, unexported key.

## Retry and backoff loops

A retry-with-backoff loop is where cancellation and unbounded growth both go wrong quietly. Three rules:

- **Wait on the backoff through a `select` against `ctx.Done()`, never a bare `time.Sleep`.** A sleep
  cannot be cancelled, so a cancelled context still pays the full delay. Wait on a timer/clock channel
  instead:

```go
select {
case <-clock.After(delay):   // an injected Clock, so tests don't sleep in real time
case <-ctx.Done():
    return ctx.Err()          // a pending backoff aborts immediately
}
```

- **Cap the exponential delay — `delay *= 2` unbounded overflows and starves.** After enough retries a
  doubling delay grows to minutes, then to `time.Duration` overflow (negative delay). Clamp it:

```go
delay *= 2
if maxDelay > 0 && delay > maxDelay {
    delay = maxDelay
}
```

  Expose `maxDelay` as an option; a retry policy without a ceiling is a latency bug waiting for the right
  input. (Add jitter too when many clients retry against one server, to avoid a synchronized thundering
  herd.)

- **Re-check `ctx.Err()` right after the operation returns, before deciding to retry.** An operation can
  return its *own* error at the same instant the context is cancelled — a naive loop then classifies that
  as retryable and loops again instead of stopping. Attribute the cancellation first:

```go
out, err := op(ctx, job)
if err == nil {
    return ok(out)
}
if ctx.Err() != nil {
    return fail(ctx.Err())    // cancelled during the op — stop now, report the cancel, don't retry
}
if !retryable(err) || attempts > maxRetries {
    return fail(err)
}
// …back off and retry
```

## Mutexes — guard shared state in place

```go
type Registry struct {
	mu sync.Mutex
	m  map[string]int
}
func (r *Registry) Inc(k string) {   // pointer receiver — never copy a mutex
	r.mu.Lock()
	defer r.mu.Unlock()
	r.m[k]++
}
```

- **Zero value is an unlocked mutex** — no init needed.
- **`Lock`/`defer Unlock`** so the unlock cannot be skipped on an early return.
- **Guard *every* access** to the protected field — one unsynchronized read is still a race.
- **`sync.RWMutex`** when reads vastly outnumber writes: many `RLock` readers, exclusive `Lock` writers.
  Do not reach for it by default — a plain `Mutex` is faster under contention unless reads truly dominate.
- **Never copy a mutex** (or a struct containing one) after first use — copy the lock and you lock a
  copy. `go vet`'s copylocks analyzer catches this.

## Atomics — for single values

`sync/atomic`'s typed atomics (1.19+) protect one value without a mutex:

```go
var reqs atomic.Int64
reqs.Add(1)
n := reqs.Load()
```

Prefer `atomic.Int64`/`atomic.Bool`/`atomic.Pointer[T]` over the older loose `atomic.AddInt64(&x, 1)`
functions. Atomics coordinate a *single* value; anything involving two related fields needs a mutex so
they change together.

## sync.Map — a narrow tool

`sync.Map` fits two specific shapes: keys written once and read many, or disjoint key sets per goroutine.
For the general case a plain `map` under a `Mutex` is simpler and usually faster. Do not reach for
`sync.Map` reflexively because "it's concurrent."

## The race detector is the arbiter

- **`go test -race ./...`** instruments memory accesses and reports any data race it *observes at
  runtime*. A reported race is undefined behavior — fix it, do not rationalize it.
- It only sees code paths that execute, so its value depends on tests actually exercising the concurrent
  paths (multiple goroutines, real contention). Write a test that hammers the shared state from several
  goroutines.
- Run it in CI as its own lane (it costs roughly 5–10× memory and 2–20× time). A concurrent package
  without a `-race` CI run is untested where it matters most.
