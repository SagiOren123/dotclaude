// Package pool is a bounded worker pool: fixed concurrency, context
// cancellation, a single-owner channel close, and a join that returns the first
// error.
//
// Run:  go vet ./...  &&  go test -race ./...
package pool

import (
	"context"
	"runtime"

	"golang.org/x/sync/errgroup"
)

// Process runs handle over every input on numWorkers worker goroutines plus one
// producer; numWorkers <= 0 means runtime.NumCPU(). It returns the first error
// a worker produced, cancelling the rest, or nil.
//
// The producer owns and closes `jobs`; the workers drain it. ctx cancellation
// propagates to handle so a slow job stops promptly.
func Process[J any](
	ctx context.Context,
	inputs []J,
	numWorkers int,
	handle func(context.Context, J) error,
) error {
	if numWorkers <= 0 {
		numWorkers = runtime.NumCPU()
	}

	g, ctx := errgroup.WithContext(ctx)
	jobs := make(chan J)

	// The producer is the only sender, so it closes jobs. It stops early once ctx
	// is cancelled (a worker failed, or the caller quit).
	g.Go(func() error {
		defer close(jobs)
		for _, in := range inputs {
			select {
			case jobs <- in:
			case <-ctx.Done():
				return ctx.Err()
			}
		}
		return nil
	})

	for range numWorkers {
		g.Go(func() error {
			for job := range jobs {
				if err := handle(ctx, job); err != nil {
					return err // errgroup cancels ctx: the producer closes jobs, in-flight handles see the cancel
				}
			}
			return nil
		})
	}

	return g.Wait()
}
