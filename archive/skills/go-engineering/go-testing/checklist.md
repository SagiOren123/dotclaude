# go-testing Checklist

- [ ] **Tests are table-driven with `t.Run(tc.name, …)` subtests** — a failure names the exact case, and `-run TestX/case` can target it.
- [ ] **One behavior per row**, with a descriptive `name` that states what the case checks.
- [ ] **Error cases are present** — a `wantErr`/`want error` column, not just happy-path rows; the error is checked with `errors.Is`/`errors.As`, not string match.
- [ ] **`got`/`want` comparison** against the standard `testing` package — `t.Errorf("got %v, want %v", got, want)`; `cmp.Diff` only for hard-to-read struct diffs.
- [ ] **`t.Helper()` is the first line of every assertion helper** — failures report the caller's line.
- [ ] **`t.Cleanup` for teardown** (temp dirs, servers, connections) — runs even when the test fails; no manual cleanup that a `t.Fatal` skips.
- [ ] **`t.Parallel()` only where rows share no mutable state** — and the suite runs `go test -race ./...`.
- [ ] **`t.Fatal`/`Fatalf` for a failure that makes the rest of the test meaningless** (a nil result you're about to deref); `t.Error`/`Errorf` to record and continue.
- [ ] **No `time.Sleep` to synchronize** — use channels, `sync.WaitGroup`, or `Eventually`-style polling with a deadline.
- [ ] **Public API tested through an external `pkg_test` package** where it forces realistic usage and breaks import cycles.
- [ ] **Benchmarks use `b.ReportAllocs()` and `b.ResetTimer()`**; fuzz targets seed with `f.Add` and never panic on valid transformations.
- [ ] **`go test -race ./...` is green and part of CI.**
