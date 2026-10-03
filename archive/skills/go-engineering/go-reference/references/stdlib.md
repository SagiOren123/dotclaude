# Standard library — reach for these first

The packages a Go author binds to before writing a helper or adding a dependency. Contracts are on
pkg.go.dev; `go doc <pkg>.<sym>` is the local copy. Since-versions verified against go.dev (2026-08).

## Errors — `errors`, `fmt`

- **`fmt.Errorf("context: %w", err)`** wraps `err` so it stays reachable via `errors.Is`/`errors.As`.
  `%v` instead of `%w` deliberately *hides* the wrapped error — use it when you do not want the inner
  error to become part of your API.
- **`errors.Is(err, target)`** walks the chain comparing against a sentinel value.
- **`errors.As(err, &target)`** walks the chain looking for a value assignable to `*target`.
- **`errors.Join(err1, err2, …)`** (1.20+) combines multiple errors into one that `Is`/`As` can inspect
  for each.
- **`errors.New`** for sentinels (`var ErrNotFound = errors.New("not found")`); a struct with an
  `Error() string` method for errors carrying data.

## Context — `context`

- **`context.Context`** is the cancellation/deadline/request-value carrier. First parameter, never a
  struct field, never `nil` (use `context.TODO()` as a placeholder).
- **`context.WithCancel` / `WithTimeout` / `WithDeadline`** return a derived context and a `cancel`
  func — always `defer cancel()`, even on the timeout variants, or `go vet` flags the lost cancel.
- **`ctx.Done()`** is the channel to `select` on; **`ctx.Err()`** says why it closed
  (`context.Canceled` / `context.DeadlineExceeded`).

## Concurrency — `sync`, `sync/atomic`

- **`sync.Mutex` / `sync.RWMutex`** — zero value is an unlocked mutex, ready to use; never copy one after
  first use (`go vet` catches copies).
- **`sync.WaitGroup`** — `Add` before starting the goroutine, `Done` (usually deferred) inside it, `Wait`
  to join. `WaitGroup.Go` (1.25) starts and tracks in one call.
- **`sync.Once`** for one-time init; **`errgroup.Group`** (golang.org/x/sync) when the goroutines can
  each fail and you want the first error plus cancellation.
- **`atomic.Int64` / `atomic.Pointer[T]`** (1.19+) — typed atomics; prefer these over the loose
  `atomic.AddInt64`-style functions.

## Collections — `slices`, `maps`, `cmp`

- **`slices`** (1.21+): `Contains`, `Index`, `Sort`, `SortFunc`, `BinarySearch`, `Equal`, `Clone`,
  `Delete`, `Insert`, and the 1.23 iterator forms (`All`, `Values`, `Collect`, `Sorted`).
- **`maps`** (1.21+): `Keys`, `Values` (iterators, 1.23), `Clone`, `Equal`, `Copy`, `DeleteFunc`.
- **`cmp`** (1.21+): `cmp.Compare`, `cmp.Ordered` constraint, `cmp.Or` for first-non-zero.
- Builtins **`min`, `max`, `clear`** (1.21) — no import.

## I/O and encoding — `io`, `bufio`, `encoding/json`

- **`io.Reader` / `io.Writer`** are the universal stream interfaces — accept them, do not accept
  `*os.File` when a `Reader` will do. `io.Copy`, `io.ReadAll`.
- **To count or drain a stream you do not keep, `io.Copy(io.Discard, r)` — not `io.ReadAll`.** `ReadAll`
  allocates the whole thing in memory; `Copy` to `io.Discard` streams it and returns the byte count with
  no allocation. Reach for `ReadAll` only when you actually need the bytes.
- **Always drain and close an `http.Response.Body`, even one you ignore.** `defer resp.Body.Close()` plus
  reading the body to EOF (an `io.Copy(io.Discard, resp.Body)` if you do not need it) is what lets the
  transport reuse the keep-alive connection — a body left partially read pins and eventually leaks a
  connection.
- **`encoding/json`**: `Marshal`/`Unmarshal`, struct tags (``json:"name,omitempty"``). Decode into a
  typed struct at the boundary, not `map[string]any`. Since **1.27** the v1 package is backed by
  **`encoding/json/v2`** for faster unmarshal; error message text may differ. New code on 1.27+ can use
  the v2 API (`encoding/json/v2`, `encoding/json/jsontext`) directly — stricter defaults (no invalid UTF-8,
  no duplicate object keys). Opt out of the v2 backend with `GOEXPERIMENT=nojsonv2` at build time if needed.
- **`uuid`** (1.27+): native UUID generation and parsing — prefer over a third-party package for new code.
- **`crypto/mldsa`** (1.27+): ML-DSA post-quantum signatures (FIPS 204); `crypto/x509` and `crypto/tls`
  integrate it.

## Time — `time`

- **`time.Duration`** is typed nanoseconds — `5 * time.Second`, never a bare `int`.
- **`time.Time`** comparisons use `.Before`/`.After`/`.Equal`, not `<`. Monotonic clock is carried
  automatically for elapsed-time measurement.

## Testing — `testing`

- **`*testing.T`** (tests), **`*testing.B`** (benchmarks), **`*testing.F`** (fuzz), **`testing.TB`** (the
  shared interface for helpers). Covered in depth by `go-testing`.

## The nil trap

`nil` is typed. A `nil` map reads fine but panics on write. A `nil` slice appends fine. A `nil` channel
blocks forever. And an **interface holding a typed nil pointer is not nil** — `var p *T = nil; var e
error = p; e != nil` is *true*, because the interface carries the `*T` type. Returning a concrete nil
pointer through an `error` return is the classic "my err is never nil" bug; return a literal `nil`.
