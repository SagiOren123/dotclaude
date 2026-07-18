# Table-driven tests, subtests, and helpers

Source: the `testing` package docs, Go Wiki TableDrivenTests, and Effective Go, verified 2026-07.

## The table-driven shape

The canonical Go test: a slice of case structs, each with a `name`, looped with `t.Run`:

```go
func TestParseID(t *testing.T) {
	tests := []struct {
		name    string
		in      string
		want    string
		wantErr bool
	}{
		{name: "strips prefix", in: "user_42", want: "42"},
		{name: "empty", in: "", wantErr: true},
		{name: "bad prefix", in: "order_1", wantErr: true},
	}
	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			got, err := ParseID(tc.in)
			if (err != nil) != tc.wantErr {
				t.Fatalf("ParseID(%q) error = %v, wantErr %v", tc.in, err, tc.wantErr)
			}
			if got != tc.want {
				t.Errorf("ParseID(%q) = %q, want %q", tc.in, got, tc.want)
			}
		})
	}
}
```

Why this shape:

- **`t.Run(tc.name, …)`** makes each row a named subtest — a failure names the case, and
  `go test -run TestParseID/empty` runs one row.
- **One behavior per row.** A row asserts one outcome; do not fold three checks into one case.
- **Descriptive names** state the behavior (`"bad prefix"`), not `"case 3"`.

## `got` / `want`, and the standard package

Compare `got` against the expected `want`, and report both:

```go
if got != want {
	t.Errorf("Foo(%v) = %v, want %v", in, got, want)
}
```

The standard `testing` package is enough for most tests — no assertion framework. For **structs and
slices** where `==` is awkward or the diff is unreadable, use `github.com/google/go-cmp/cmp`:

```go
if diff := cmp.Diff(want, got); diff != "" {
	t.Errorf("Foo() mismatch (-want +got):\n%s", diff)
}
```

`cmp.Diff` gives a readable field-level diff. Reach for it for that reason — not to import a whole
`assert`/`require` DSL, which most Go reviewers consider non-idiomatic.

## `t.Fatal` vs `t.Error`

- **`t.Fatalf`** — stop this test now; the rest would panic or be meaningless (a `nil` you are about to
  dereference). It calls `runtime.Goexit`, so only use it on the test's own goroutine.
- **`t.Errorf`** — record the failure and keep going; use it to collect several independent assertions in
  one run.

## `t.Helper()` and `t.Cleanup`

```go
func mustParse(t *testing.T, s string) Config {
	t.Helper()                       // failures report the CALLER's line, not this one
	cfg, err := Parse(s)
	if err != nil {
		t.Fatalf("parse %q: %v", s, err)
	}
	return cfg
}

func TestThing(t *testing.T) {
	dir := t.TempDir()               // auto-removed at test end
	srv := startServer(t)
	t.Cleanup(srv.Close)             // runs even if the test fails — no leaked server
	…
}
```

- **`t.Helper()`** — first line of any assertion/setup helper, so the failure points where it was called.
- **`t.Cleanup(fn)`** — teardown that runs after the test (and subtests) finish, even on `t.Fatal`.
  Prefer it over `defer`, which a `t.Fatal` on a helper goroutine can skip.
- **`t.TempDir()`** — a per-test temp directory, cleaned up automatically.

## External test package

A file `package foo_test` in the same directory tests `foo` through its **public API only**. Use it to:

- keep tests honest (you can only touch exported symbols, like a real caller);
- break an import cycle (the test needs a package that imports `foo`).

Internal white-box tests stay in `package foo`; use them sparingly, for genuinely internal invariants.

## Golden files

For large output (formatted text, generated code), compare against a checked-in "golden" file, and
regenerate it behind a flag:

```go
var update = flag.Bool("update", false, "update golden files")
// …
if *update {
	os.WriteFile(golden, got, 0o644)
}
want, _ := os.ReadFile(golden)
if !bytes.Equal(got, want) {
	t.Errorf("output differs from %s (run -update to regenerate)", golden)
}
```
