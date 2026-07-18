# go-testing Anti-Patterns

Each passes `go test` today and misleads, flakes, or hides a bug tomorrow.

## A table with no subtests

```go
for _, tc := range tests {
	got := Parse(tc.in)
	if got != tc.want {
		t.Errorf("Parse(%q) = %q, want %q", tc.in, got, tc.want)  // ← which row? all of them run together
	}
}
```

Without `t.Run(tc.name, …)`, a failure does not name the case, `-run` cannot target one, and one `t.Fatal`
stops the whole loop. Wrap the body in `t.Run(tc.name, func(t *testing.T){ … })` so each row is an
isolated, addressable subtest.

## Helper without `t.Helper()`

```go
func assertOK(t *testing.T, err error) {
	if err != nil {
		t.Fatalf("unexpected: %v", err)  // ← failure points HERE, not at the caller
	}
}
```

Every failure reports this helper's line, not the test line that called it — useless for locating the
problem. `t.Helper()` as the first statement makes the failure report the caller. Non-negotiable for any
shared assertion/setup helper.

## `time.Sleep` to wait for a goroutine

```go
go server.Start()
time.Sleep(100 * time.Millisecond)  // ← hope it's ready; flaky on a loaded CI, slow always
resp, _ := http.Get(url)
```

The sleep is either too short (flaky) or too long (slow), and it is always both on different machines.
Synchronize for real: a `ready chan struct{}` the server closes, `httptest.NewServer` (which is ready on
return), or poll with a deadline. `time.Sleep` in a test is a race waiting to fail.

## Testing implementation instead of behavior

```go
if store.internalCache.len != 3 {   // ← asserts on a private field / internal representation
	t.Error("cache wrong size")
}
```

This breaks on every refactor that preserves behavior, and it does not verify what a caller experiences.
Test through the public API: put three items, get them back, confirm the observable result. If a private
detail matters, it should surface through public behavior — assert on that.

## Sharing mutable state across parallel subtests

```go
counter := 0
for _, tc := range tests {
	t.Run(tc.name, func(t *testing.T) {
		t.Parallel()
		counter++                    // ← data race across parallel subtests
		…
	})
}
```

Parallel subtests run concurrently, so shared `counter` (or a shared map, or a package-level var) is a
data race `-race` will flag. Give each subtest its own state, or do not mark it parallel. (On 1.22+ the
range variable itself is safe to capture; the shared *state* is the bug.)

## Only the happy path

```go
tests := []struct{ in, want string }{
	{"user_1", "1"},
	{"user_42", "42"},           // ← every row is valid input; the error branch is untested
}
```

The interesting behavior of a parser is what it does with *bad* input. Add rows that exercise the error
path (`wantErr: true`) and assert the error with `errors.Is`/`errors.As`. Coverage that is all happy path
is coverage of the easy half.

## Asserting on a wrapped error's string

```go
if err.Error() != "not found" {   // ← breaks the moment the error is wrapped with context
	t.Error("wrong error")
}
```

Once production code wraps the error with context, the string changes and the test fails for the wrong
reason. Assert with `errors.Is(err, ErrNotFound)` or `errors.As` — the same rule as production code.
