// Tests for a small package at every level the toolchain checks: a table with
// error rows, a helper, a concurrency test, a fake-clock test, a benchmark, a
// fuzz target, and an example that doubles as documentation.
//
// Run: go test -race ./...; go test -bench=. -count=10 ./...; go test -fuzz=FuzzParseID ./...
//
// An external test package sees only the exported API, as a caller does.
package idutil_test

import (
	"context"
	"errors"
	"fmt"
	"strings"
	"sync"
	"testing"
	"testing/synctest"
	"time"

	"example.com/app/idutil"
)

func TestParseID(t *testing.T) {
	tests := []struct {
		name    string
		in      string
		want    string
		wantErr error
	}{
		{name: "strips prefix", in: "user_42", want: "42"},
		{name: "long id", in: "user_1234567890", want: "1234567890"},
		{name: "empty", in: "", wantErr: idutil.ErrEmpty},
		{name: "bad prefix", in: "order_1", wantErr: idutil.ErrBadPrefix},
	}
	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			t.Parallel()
			got, err := idutil.ParseID(tc.in)
			if !errors.Is(err, tc.wantErr) {
				t.Fatalf("ParseID(%q) err = %v, want %v", tc.in, err, tc.wantErr)
			}
			if got != tc.want {
				t.Errorf("ParseID(%q) = %q, want %q", tc.in, got, tc.want)
			}
		})
	}
}

func mustParse(t *testing.T, s string) string {
	t.Helper()
	got, err := idutil.ParseID(s)
	if err != nil {
		t.Fatalf("ParseID(%q): %v", s, err)
	}
	return got
}

func TestParseIDHelper(t *testing.T) {
	if got := mustParse(t, "user_7"); got != "7" {
		t.Errorf("got %q, want %q", got, "7")
	}
}

// Under -race this also catches an unsynchronized field in Counter.
func TestCounterConcurrent(t *testing.T) {
	c := idutil.NewCounter()
	var wg sync.WaitGroup
	for range 100 {
		wg.Go(c.Inc)
	}
	wg.Wait()
	if got := c.Value(); got != 100 {
		t.Errorf("Value() = %d, want 100", got)
	}
}

// Inside the bubble the clock is fake: the sleeps return at once, in order.
func TestDeadline(t *testing.T) {
	synctest.Test(t, func(t *testing.T) {
		ctx, cancel := context.WithTimeout(t.Context(), 5*time.Second)
		defer cancel()

		time.Sleep(5*time.Second - time.Nanosecond)
		synctest.Wait()
		if err := ctx.Err(); err != nil {
			t.Fatalf("before deadline: ctx.Err() = %v, want nil", err)
		}

		time.Sleep(time.Nanosecond)
		synctest.Wait()
		if err := ctx.Err(); !errors.Is(err, context.DeadlineExceeded) {
			t.Fatalf("at deadline: ctx.Err() = %v, want DeadlineExceeded", err)
		}
	})
}

func BenchmarkParseID(b *testing.B) {
	b.ReportAllocs()
	for b.Loop() {
		_, _ = idutil.ParseID("user_1234567890")
	}
}

func FuzzParseID(f *testing.F) {
	for _, seed := range []string{"user_1", "user_", "order_9", ""} {
		f.Add(seed)
	}
	f.Fuzz(func(t *testing.T, s string) {
		got, err := idutil.ParseID(s)
		if err != nil {
			return
		}
		if want := strings.TrimPrefix(s, "user_"); got != want {
			t.Errorf("ParseID(%q) = %q, want %q", s, got, want)
		}
	})
}

func ExampleParseID() {
	id, _ := idutil.ParseID("user_42")
	fmt.Println(id)
	// Output: 42
}
