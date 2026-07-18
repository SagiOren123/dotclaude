// A test file exercising one small package at every level the standard toolchain
// checks: table-driven subtests, error assertions with errors.Is, a helper with
// t.Helper, a concurrency test under -race, a benchmark, a fuzz target, and an
// example that doubles as verified documentation.
//
// Run: `go test -race ./...` for the tests, `go test -bench=. -benchmem ./...`
// for the benchmark, and `go test -fuzz=FuzzParseID ./...` for the fuzz target.
//
// External test package (`_test`): tests only the public API, like a real caller.
package idutil_test

import (
	"errors"
	"fmt"
	"strings"
	"sync"
	"testing"

	"example.com/app/idutil"
)

// ── table-driven, one behavior per row, error cases included ──────────────────

func TestParseID(t *testing.T) {
	tests := []struct {
		name    string
		in      string
		want    string
		wantErr error // the sentinel we expect, or nil
	}{
		{name: "strips prefix", in: "user_42", want: "42"},
		{name: "long id", in: "user_1234567890", want: "1234567890"},
		{name: "empty", in: "", wantErr: idutil.ErrEmpty},
		{name: "bad prefix", in: "order_1", wantErr: idutil.ErrBadPrefix},
	}
	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			got, err := idutil.ParseID(tc.in)
			if tc.wantErr != nil {
				if !errors.Is(err, tc.wantErr) { // errors.Is, never string comparison
					t.Fatalf("ParseID(%q) err = %v, want %v", tc.in, err, tc.wantErr)
				}
				return
			}
			if err != nil {
				t.Fatalf("ParseID(%q) unexpected err: %v", tc.in, err)
			}
			if got != tc.want {
				t.Errorf("ParseID(%q) = %q, want %q", tc.in, got, tc.want)
			}
		})
	}
}

// ── a helper: t.Helper so failures point at the caller ────────────────────────

func mustParse(t *testing.T, s string) string {
	t.Helper()
	got, err := idutil.ParseID(s)
	if err != nil {
		t.Fatalf("mustParse(%q): %v", s, err)
	}
	return got
}

func TestParseID_RoundTrips(t *testing.T) {
	if got := mustParse(t, "user_7"); got != "7" {
		t.Errorf("got %q, want %q", got, "7")
	}
}

// ── concurrency: exercise the shared type from many goroutines under -race ─────

func TestCounterConcurrent(t *testing.T) {
	c := idutil.NewCounter()
	var wg sync.WaitGroup
	for range 100 {
		wg.Add(1)
		go func() {
			defer wg.Done()
			c.Inc()
		}()
	}
	wg.Wait()
	if got := c.Value(); got != 100 {
		t.Errorf("Value() = %d, want 100", got) // -race also flags an unsynchronized field
	}
}

// ── benchmark: b.Loop (Go 1.24+), ReportAllocs, ResetTimer ────────────────────

func BenchmarkParseID(b *testing.B) {
	const input = "user_1234567890"
	b.ReportAllocs()
	b.ResetTimer()
	for b.Loop() {
		_, _ = idutil.ParseID(input)
	}
}

// ── fuzz: seed, then assert a property (and never panic) ──────────────────────

func FuzzParseID(f *testing.F) {
	f.Add("user_1")
	f.Add("user_")
	f.Add("order_9")
	f.Fuzz(func(t *testing.T, s string) {
		got, err := idutil.ParseID(s)
		if err != nil {
			return // an error is a valid outcome; the point is that it must not panic
		}
		if strings.HasPrefix(s, "user_") && got != s[len("user_"):] {
			t.Errorf("ParseID(%q) = %q, want the suffix after user_", s, got)
		}
	})
}

// ── example: compiled, run, output-checked, and rendered on pkg.go.dev ─────────

func ExampleParseID() {
	id, _ := idutil.ParseID("user_42")
	fmt.Println(id)
	// Output: 42
}
