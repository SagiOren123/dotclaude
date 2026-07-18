---
name: go-testing
description: Test Go to a consistent standard — table-driven tests with t.Run subtests, one behavior per row, the standard testing package, t.Parallel where independent, and the race detector run as part of the suite. Use when asked to write or fix Go tests, structure table-driven cases, add subtests, use t.Helper/t.Cleanup, write benchmarks or fuzz targets, test concurrent code under -race, or choose between stdlib testing and a helper library.
---

# Go Testing

Produces tests a Go reviewer trusts: table-driven with `t.Run` subtests so a failure names the case, one
behavior per row, `got`/`want` comparison against the standard `testing` package, `t.Parallel()` where
rows are independent, and `go test -race ./...` as the arbiter for anything concurrent.

The rules are in `~/gitClones/dotclaude/customRepos/go-engineering/CLAUDE.md`. The authority is
`~/gitClones/dotclaude/customRepos/go-engineering/skills/go-reference/`. This skill is how to apply them.

## Start here

1. **Table-driven with `t.Run` subtests, one behavior per row.** A slice of cases with a `name`, looped
   with `t.Run(tc.name, …)` so a failure points at the exact case and `-run` can target it.
   `references/table-driven.md`.
2. **`got`/`want` and the standard `testing` package.** Compare `got` against `want`; `t.Errorf("got %v,
   want %v", got, want)`. Reach for `go-cmp` (`cmp.Diff`) only when the struct diff is unreadable — not a
   full assertion framework. `references/table-driven.md`.
3. **`t.Helper()` in every assertion helper, `t.Cleanup` for teardown.** `t.Helper()` makes failures
   report the caller's line; `t.Cleanup` registers teardown that runs even on failure. `references/table-driven.md`.
4. **`t.Parallel()` where rows are independent, and run under `-race`.** Independent subtests call
   `t.Parallel()`; the suite runs `go test -race ./...`. On 1.22+ no range-variable capture is needed.
   `references/parallel-and-race.md`.
5. **Benchmarks and fuzz targets live beside the tests.** `Benchmark…` with `b.ResetTimer`/`b.ReportAllocs`;
   `Fuzz…` with `f.Add` seeds and a `f.Fuzz` body that must not panic. `references/benchmarks-and-fuzz.md`.
6. **Check `anti-patterns.md`**, then run `checklist.md`. `templates/example_test.go` is a full starting
   point.

## The decisions this skill exists to get right

| Question | Answer | Where |
|---|---|---|
| How do I structure many cases? | Table of structs + `t.Run(tc.name, …)` | `references/table-driven.md` |
| stdlib or an assertion library? | stdlib `testing` + `got`/`want`; `go-cmp` for hard diffs only | `references/table-driven.md` |
| How do I get a clean failure line from a helper? | `t.Helper()` as the first line | `references/table-driven.md` |
| When can subtests run in parallel? | When they share no mutable state — then `t.Parallel()` | `references/parallel-and-race.md` |
| How do I test concurrent code? | Exercise it from many goroutines, run `-race` | `references/parallel-and-race.md` |
| How do I measure / fuzz? | `Benchmark…`/`b.ReportAllocs`; `Fuzz…`/`f.Add` | `references/benchmarks-and-fuzz.md` |

## References

| File | Covers |
|---|---|
| `references/table-driven.md` | Table structure, subtests, `got`/`want`, `t.Helper`/`t.Cleanup`, `go-cmp`, external test packages, golden files |
| `references/parallel-and-race.md` | `t.Parallel()`, shared-state hazards, the race detector as part of the suite, `-run`/`-count`, flakiness |
| `references/benchmarks-and-fuzz.md` | `testing.B` benchmarks, `ReportAllocs`, `testing.F` fuzzing, seed corpus, example tests as docs |

## Verify

`go test -race ./...` green, and a failure names the case:

```go
func TestParseID(t *testing.T) {
	tests := []struct {
		name    string
		in      string
		want    string
		wantErr bool
	}{
		{name: "strips prefix", in: "user_42", want: "42"},
		{name: "bad prefix", in: "order_1", wantErr: true},
	}
	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			got, err := ParseID(tc.in)
			if (err != nil) != tc.wantErr {
				t.Fatalf("ParseID(%q) err = %v, wantErr %v", tc.in, err, tc.wantErr)
			}
			if got != tc.want {
				t.Errorf("ParseID(%q) = %q, want %q", tc.in, got, tc.want)
			}
		})
	}
}
```

Run `go test -race ./...`. A test that shares state across parallel subtests, a helper without
`t.Helper()`, or a missing error-case row shows up here or in review — that is the test.
