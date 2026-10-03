# Channels and select

Source: Effective Go, the spec (go.dev/ref/spec), and go.dev/blog concurrency posts, verified 2026-07.

## Buffered vs unbuffered

- **Unbuffered** (`make(chan T)`) — a send blocks until a receiver is ready; it is a *synchronization
  point*. Use it to hand off work and know the receiver took it.
- **Buffered** (`make(chan T, n)`) — a send blocks only when the buffer is full. Use it to decouple
  producer and consumer speeds, or to allow a known number of sends without a receiver yet (e.g. one
  per worker for a "done" signal). The buffer size is a capacity decision, not a performance dial —
  do not pick a big number to "avoid blocking."

## Close semantics — the sender owns the close

- **Only the sender closes, and exactly once.** Closing signals "no more values will be sent."
- **Sending on a closed channel panics. Closing a closed channel panics.** Receiving from a closed
  channel returns immediately with the zero value.
- **`v, ok := <-ch`** — `ok` is false once the channel is closed and drained, distinguishing "closed"
  from "received a zero value."
- **`for v := range ch`** drains the channel until it is closed — the idiomatic consumer loop.

With multiple senders, no single sender can safely close. Coordinate: cancel via `context`, let each
sender return, and have one owner close the channel after a `WaitGroup` confirms all senders stopped.

## `select` — wait on several channels

```go
select {
case v := <-in:
	handle(v)
case out <- result:
	// sent
case <-ctx.Done():
	return ctx.Err()          // cancellation is just another case
default:
	// runs if no other case is ready — makes the select non-blocking
}
```

- A `select` with no ready case blocks (unless there is a `default`).
- If several cases are ready, one is chosen at random — do not rely on order.
- **`<-ctx.Done()` as a case** is how a blocking operation becomes cancellable.

## Timeouts and tickers — mind the leak

```go
// One-shot timeout, correctly:
t := time.NewTimer(5 * time.Second)
defer t.Stop()
select {
case v := <-in:
	handle(v)
case <-t.C:
	return errTimeout
}
```

`time.After(d)` is convenient but allocates a timer that lives until it fires — **fine once, a leak in a
loop**. In a hot `select`, use a `time.Timer`/`Ticker` you create outside the loop and `Stop`.

## nil-channel tricks

A receive or send on a **nil channel blocks forever** — which is useful in `select`: setting a channel
variable to `nil` disables its case. This is how you "turn off" the input side of a pipeline once its
source is exhausted, without restructuring the `select`.

```go
for in != nil || out != nil {
	select {
	case v, ok := <-in:
		if !ok { in = nil; continue }   // disable this case once in is drained
		buf = append(buf, v)
	case out <- next(buf):
		// …
	}
}
```

## Channels are for ownership transfer, not shared memory

Send a value on a channel to *transfer ownership* of it to the receiver — after which the sender must not
touch it. That is what "share memory by communicating" means: the value is only ever mutated by whichever
goroutine currently owns it. If instead two goroutines keep touching the same value, that is shared state
and needs a mutex — not a channel.
