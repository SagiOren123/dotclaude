# Benchmarks, fuzzing, and example tests

Source: the `testing` package docs and go.dev/doc/security/fuzz, verified 2026-07.

## Benchmarks — `testing.B`

```go
func BenchmarkParseID(b *testing.B) {
	input := "user_1234567890"
	b.ReportAllocs()          // report allocations/op alongside ns/op
	b.ResetTimer()            // exclude setup above from the measurement
	for b.Loop() {            // 1.24+: the modern loop; else `for i := 0; i < b.N; i++`
		_, _ = ParseID(input)
	}
}
```

- **`b.Loop()`** (Go 1.24) is the current benchmark loop — it prevents the compiler from optimizing the
  call away and handles `b.N` internally. On older toolchains use `for i := 0; i < b.N; i++`.
- **`b.ResetTimer()`** after expensive setup so it is not counted; **`b.StopTimer`/`StartTimer`** to
  exclude per-iteration setup.
- **`b.ReportAllocs()`** surfaces `allocs/op` and `B/op` — often the number that matters more than time.
- Run: `go test -bench=. -benchmem`. Compare runs with `benchstat` (golang.org/x/perf) — a single run is
  noise; `benchstat` gives statistical significance.
- **Do not micro-benchmark without a reason.** A benchmark earns its place when there is a real
  hot path and a change to measure — not as decoration.

## Fuzzing — `testing.F`

Go has built-in coverage-guided fuzzing since 1.18:

```go
func FuzzParseID(f *testing.F) {
	f.Add("user_1")                  // seed corpus — known-interesting inputs
	f.Add("user_")
	f.Fuzz(func(t *testing.T, s string) {
		got, err := ParseID(s)
		if err != nil {
			return                   // an error is a valid outcome; just don't panic
		}
		// A property that must hold for every accepted input:
		if strings.HasPrefix(s, "user_") && got != s[len("user_"):] {
			t.Errorf("ParseID(%q) = %q, want suffix", s, got)
		}
	})
}
```

- **`f.Add(...)`** seeds the corpus with inputs whose types match the `f.Fuzz` body's parameters.
- **`f.Fuzz(func(t, args...))`** is run with mutated inputs; the fuzzer explores paths that increase
  coverage.
- Assert a **property** (an invariant that holds for all valid inputs), or simply that the code **does
  not panic** — fuzzing is exceptional at finding the input that crashes a parser.
- Run: `go test -fuzz=FuzzParseID` (runs until a failure or you stop it); a normal `go test` runs only
  the seed corpus. A failing input is saved to `testdata/fuzz/` and becomes a permanent regression test.

## Example tests — verified documentation

```go
func ExampleParseID() {
	id, _ := ParseID("user_42")
	fmt.Println(id)
	// Output: 42
}
```

An `Example…` function with an `// Output:` comment is **compiled, run, and its output checked** by
`go test`, *and* rendered on pkg.go.dev as documentation. It is the only kind of doc that cannot rot —
if the example stops producing the stated output, the test fails. Write one for each exported function
whose usage is non-obvious.
