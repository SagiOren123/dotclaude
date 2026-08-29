# Parallelism and the race detector

Source: the `testing` package docs and the race detector guide (go.dev/doc/articles/race_detector),
verified 2026-08.

## `t.Parallel()`

A subtest that calls `t.Parallel()` pauses until the parent test's serial phase finishes, then runs
concurrently with other parallel subtests:

```go
for _, tc := range tests {
	t.Run(tc.name, func(t *testing.T) {
		t.Parallel()                 // this row runs alongside the other parallel rows
		got := Pure(tc.in)
		if got != tc.want {
			t.Errorf("got %v, want %v", got, tc.want)
		}
	})
}
```

The precondition: **the subtests must share no mutable state.** Each row must operate only on its own
`tc` and local variables — no shared counter, no shared map, no package-level var mutated in the body.
If they do share state, `-race` will flag it; if they merely contend on a slow resource, parallelism
speeds the suite up.

**On Go 1.22+** the loop variable `tc` is per-iteration, so capturing it in the parallel closure is safe
with no `tc := tc` line. On a pre-1.22 floor you still need the shadow — the classic parallel-subtest
bug where every subtest saw the last `tc`.

## The race detector is part of the suite

```bash
go test -race ./...
```

- Instruments memory accesses; reports a data race the moment two goroutines touch the same location
  without synchronization and at least one writes.
- A reported race is **undefined behavior**, not a style nit — fix it.
- It only observes paths that *run*, so its value depends on tests that actually exercise concurrency.
  For a concurrent type, write a test that drives it from many goroutines:

```go
func TestCounterConcurrent(t *testing.T) {
	c := NewCounter()
	var wg sync.WaitGroup
	for range 100 {
		wg.Add(1)
		go func() { defer wg.Done(); c.Inc() }()
	}
	wg.Wait()
	if got := c.Value(); got != 100 {
		t.Errorf("got %d, want 100", got)   // -race also flags the unsynchronized field
	}
}
```

Run `-race` in CI as its own lane (roughly 5–10× memory, 2–20× time). A concurrent package without a
`-race` run is untested where it matters most.

## Goroutine leak profile (1.27+)

The **`goroutineleak`** profile (`runtime/pprof`, `/debug/pprof/goroutineleak`) complements `-race`: it
finds goroutines permanently blocked on synchronization primitives. Not a substitute for `-race` (races are
undefined behavior); useful when debugging hangs or suspected leaks. See `go-reference/references/tooling-index.md`.

## Flakiness — hunt it, don't tolerate it

- **`go test -race -count=10 ./...`** re-runs to shake out order-dependent flakes.
- **`-run TestX/case`** isolates one subtest to reproduce.
- A flaky test is a real defect — a hidden race, a `time.Sleep` synchronization, or shared state — not
  something to `t.Skip`. Diagnose it; do not paper over it with a retry.

## No `time.Sleep` to synchronize

Waiting a fixed duration for a goroutine to "be ready" is both flaky and slow. Synchronize explicitly: a
`ready`/`done` channel, a `sync.WaitGroup`, `httptest.NewServer` (ready on return), or poll a condition
with a deadline (an `Eventually` helper). A sleep is a race that has not failed yet.
