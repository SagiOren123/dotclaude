// Package pool shows a bounded worker pool with the four properties that pass
// `go test -race`: fixed concurrency, context cancellation, single-owner channel
// close, and a clean join that surfaces the first error.
//
// Run:  go vet ./...  &&  go test -race ./...
package pool

import (
	"context"
	"runtime"

	"golang.org/x/sync/errgroup"
)

// Process runs handle over every job, using at most numWorkers goroutines. It
// returns the first error any worker produced (cancelling the rest), or nil.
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

	// Producer: the single owner of `jobs`, so it is the one that closes it.
	// It stops early if ctx is cancelled (a worker failed, or the caller quit).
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

	// Workers: a fixed number, each draining `jobs` until it is closed.
	for range numWorkers {
		g.Go(func() error {
			for job := range jobs {
				if err := handle(ctx, job); err != nil {
					return err // errgroup cancels ctx; siblings unwind via <-ctx.Done()
				}
			}
			return nil
		})
	}

	// Wait joins the producer and every worker, returning the first error.
	return g.Wait()
}
