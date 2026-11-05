# go-rules reference

The reasons and worked cases behind each SKILL.md section, under the same headings, and the standard idioms SKILL.md leaves out, which bind as rules too. Read the section before writing or reviewing code it covers, and when a borderline case falls in it.

## Baseline

### Versions

Checked on go1.27.3 against `$(go env GOROOT)/api/go1.NN.txt`, the spec, and `go doc`; the `omitzero` and `tidy -diff` dates are not checked locally; confirm them in the release notes. Use these when a module's `go` directive is older than the feature.

| Feature | Since |
|---|---|
| Loop variables per iteration; `for i := range n` | 1.22 |
| Range-over-func iterators, `iter`; timers collected without `Stop`; `go mod tidy -diff` | 1.23 |
| `tool` directive and `go tool`; `b.Loop()`; `t.Context()`; generic type aliases; `omitzero` JSON tag | 1.24 |
| `sync.WaitGroup.Go`; `testing/synctest`; `t.Output()`, `t.Attr()` | 1.25 |
| `errors.AsType`; `new(expr)`; `t.ArtifactDir()`; modernizers in `go fix` | 1.26 |
| Generic methods (not on interfaces); `encoding/json/v2` backs v1; `uuid`; `crypto/mldsa`; `goroutineleak` profile | 1.27 |

Three facts commonly stated wrong from memory:

- **Loop capture is fixed** since 1.22: `for _, u := range urls { go func() { fetch(u) }() }` sees a fresh `u` each pass.
- **A nil pointer in an interface is not a nil interface.** `var p *MyErr; var err error = p; err != nil` is true.
- **`go build` runs no vet checks; `go test` runs only a subset** (atomic, bools, buildtag, directive, errorsas, ifaceassert, nilfunc, printf, slog, stdversion, stringintconv, tests). `go vet ./...` is its own step.

### go fix

Since 1.26, `go fix` applies modernizers (`go tool fix help` lists them), each gated on the module's `go` directive: `any`, `forvar` (drops `i := i`), `rangeint`, `minmax`, `slicescontains`, `slicessort`, `mapsloop`, `stringscut`, `stringsseq`, `waitgroupgo`, `errorsastype`, `newexpr`, `omitzero`, `testingcontext`, and more. `go fix -diff ./...` prints the patch and exits non-zero when it is not empty, so it works as a gate. Read each hunk before applying a bulk run; a rewrite of hot code (`stringsbuilder`) can deserve its own commit.

## Code

### Interfaces

The textbook case: a function that calls one method on a fat dependency.

```go
// Declared by the consumer; *http.Client satisfies it, so does a test stub.
type Doer interface {
	Do(*http.Request) (*http.Response, error)
}

func Fetch(ctx context.Context, c Doer, url string) (*Result, error) { … }
```

The interface earns its place only because a caller substitutes the value. A `*Config` or value type the function owns stays concrete. A single-method interface is named for its method plus `-er` (`Reader`, `Doer`). Return an interface only from a factory that really hands back several implementations.

Method sets: a `*T` has the methods of `T` and `*T`; a `T` has only `T`'s. A pointer-receiver method is not in the interface a plain `T` value satisfies.

Embedding promotes the embedded type's exported methods into your public API. Use a named field when they should not be part of it.

Generic methods (1.27+) may declare their own type parameters, as `math/rand/v2`'s `(*Rand).N` does. An interface method cannot, and a generic method does not satisfy an interface method.

### Zero values

```go
type Cache struct{ m map[string]string }
func (c *Cache) Set(k, v string) { c.m[k] = v } // panics on a zero Cache
```

Either lazily `make` the map in `Set`, or make `NewCache` the only way to a `Cache` and say so in its doc comment. `sync.Mutex`, `bytes.Buffer`, and `sync.WaitGroup` are the model: `var x T` is ready.

### Defer

- `defer` the release right after the acquire's error check, never before it: a deferred `resp.Body.Close()` on a failed request panics.
- `defer` runs at function exit, not block exit, so a `defer f.Close()` in a loop holds every file open until the function returns.
- Deferred arguments are evaluated at the `defer`; a deferred closure sees final values.
- A failed `Close` on a writer loses data. With a named return: `defer func() { err = errors.Join(err, f.Close()) }()`.

### Slices and maps

- A slice is a header (pointer, len, cap). A callee that writes an element writes the caller's array; an `append` in the callee may or may not reallocate.
- `xs[:n]` shares storage: a later `append` to it can overwrite `xs[n]`, or not, depending on capacity. Return `slices.Clone(xs[:n])`, or `xs[:n:n]` to force the next `append` to copy.
- Ranging copies the element; to mutate in place, index (`xs[i].f = …`).
- An empty slice is `var t []T`, not `[]T{}`, except where a JSON `[]` vs `null` matters.
- Assigning a map shares it. Reading a nil map returns zero values; writing panics. Iteration order is random. Concurrent read and write is a race and can crash the program.

### I/O and JSON

- Take `io.Reader`/`io.Writer`, not `*os.File`.
- Decode external data into a typed struct, never `map[string]any` passed inward.
- `io.ReadAll` buffers the whole stream; to count or discard it, `io.Copy(io.Discard, r)`.
- Since 1.27, `encoding/json` v1 is implemented on `encoding/json/v2`; some error texts changed. New code on 1.27+ may import v2, which is stricter by default: case-sensitive field matching, no duplicate keys, no invalid UTF-8.
- `omitzero` (1.24) omits a struct or `time.Time` field at its zero value, which `omitempty` never did.

### Naming

From Go Code Review Comments and Effective Go:

- Package names are short and lower-case, and are what the importer reads: `retry.Do`, `user.New`, never `user.UserService` (stutter) or `util.Retry`. No `util`, `common`, or `misc` package.
- Initialisms are one case as a unit: `URL`/`url`, `appID`, `xmlHTTPRequest`, never `appId` or `ServeHttp`.
- Locals are short when their scope is short; exported names are descriptive. Every name is MixedCaps or mixedCaps; constants too, never `MAX_SIZE`.
- Getters drop `Get`: getter `Owner()`, setter `SetOwner()`.
- Every exported identifier has a doc comment starting with its name. Package docs are a `// Package name …` comment, in `doc.go` for a large package.
- Receivers are one or two letters, never `self` or `this`.
- Pointer receiver when a method mutates, the struct is large, or any other method already needs one; then all of the type's methods take a pointer; otherwise all take a value.

## Errors

### Wrapping

```go
return fmt.Errorf("read %s: %w", path, err) // callers may errors.Is/AsType the *fs.PathError
return fmt.Errorf("read %s: %v", path, err) // same text; the cause is no longer reachable
```

The message is identical; `%w` only decides whether programs downstream can inspect the cause. Since 1.20 one `Errorf` may carry several `%w` verbs, and `errors.Join` builds a multi-error that `Is`/`As` search branch by branch. Context at each layer builds a trail: `create user alice: store.Insert: exec: connection refused`. Error strings are lower-case with no trailing punctuation, since they are joined into that trail.

### Inspecting

```go
if errors.Is(err, store.ErrNotFound) { … }

if perr, ok := errors.AsType[*fs.PathError](err); ok { // 1.26+
	log.Printf("failed on %s", perr.Path)
}
```

On an older directive, `var perr *fs.PathError; if errors.As(err, &perr) { … }`. A type may define `Is(target error) bool` so that it also matches a sentinel; keep that rare.

### Sentinel or typed

| The caller needs to… | Return |
|---|---|
| Report it up | `fmt.Errorf("…: %w", err)`, nothing exported |
| Branch on which condition happened | Sentinel `var ErrNotFound = errors.New("not found")`, wrapped with context |
| Read data off it (field, code, retry-after) | `type ValidationError struct{ Field string }` with `func (e *ValidationError) Error() string` |

A function documented to return `ErrNotFound` wraps to it rather than passing a dependency's error through, or callers' `errors.Is` breaks.

### Boundaries

| Layer | Does with an error |
|---|---|
| Helper, service | Wraps with context, returns; may branch with `errors.Is` |
| Top (`main`, handler, worker loop) | Logs once; maps to exit code, HTTP status, or retry |

Error path first, happy path at the left margin: `if err != nil { return … }`, no `else` after a `return`.

Return errors; `panic` only on a violated invariant. A `recover` belongs at the top layer only, at a boundary that must survive one bad unit (a request handler, a worker loop):

```go
defer func() {
	if p := recover(); p != nil {
		log.Printf("panic in handler: %v", p)
		http.Error(w, "internal error", http.StatusInternalServerError)
	}
}()
```

## Concurrency

### Joining

```go
var wg sync.WaitGroup
for _, u := range urls {
	wg.Go(func() { fetch(u) }) // 1.25+; before: wg.Add(1) outside, defer wg.Done() inside
}
wg.Wait()
```

When the goroutines can fail, `golang.org/x/sync/errgroup`: `g, ctx := errgroup.WithContext(ctx)` cancels `ctx` on the first error, `g.Wait()` returns it, and `g.SetLimit(n)` bounds concurrency. [templates/worker_pool.go](templates/worker_pool.go) is the bounded pool with a single-owner close.

One-time init is `sync.OnceValue(func() *DB { return connect() })` (1.21+), not hand-rolled double-checked locking.

Leaks: `go.uber.org/goleak` in a test's teardown fails on goroutines that outlive it; `synctest.Test` fails when goroutines in its bubble deadlock; the `goroutineleak` profile (`runtime/pprof`, 1.27) lists goroutines blocked forever in a running program.

### Channels

- Unbuffered is a hand-off: the send completes when a receiver takes it. A buffer size is a capacity decision, not a way to "avoid blocking".
- Only the sender closes a channel, once; with several senders, one owner closes after all have stopped. Sending on or closing a closed channel panics. `v, ok := <-ch` reports closed; `for v := range ch` drains until close.
- In a `select`, several ready cases are picked at random; `default` makes it non-blocking.
- A nil channel blocks forever, so setting a channel variable to `nil` disables its `select` case once its source is drained.
- Sending a pointer hands it over: the sender stops touching it. Two goroutines that keep touching one value need a mutex.

### Timers

Since 1.23 an unreferenced timer is collected without `Stop`, so `time.After` in a `select` loop no longer leaks; prefer it over `NewTimer` when it will do. That holds only for modules whose `go` directive is 1.23 or later.

### Shared state

- `Lock` then `defer Unlock`. `sync.RWMutex` only when reads dominate measurably; a plain `Mutex` is cheaper under contention.
- A value receiver on a type with a mutex copies the lock and protects nothing; `go vet`'s `copylocks` catches it.
- `atomic.Int64`, `atomic.Bool`, `atomic.Pointer[T]` over `atomic.AddInt64(&x, 1)`. Two fields that change together need a mutex.
- `sync.Map` fits keys written once and read many times, or disjoint keys per goroutine; otherwise a map under a `Mutex`.

### Context

- `ctx context.Context` is the first parameter, never a struct field, never `nil` (`context.TODO()` until you have one). Every `WithCancel`/`WithTimeout` is followed by `defer cancel()`.
- `context.WithValue` carries request-scoped data (a trace ID) under an unexported key type, never optional arguments.

### Retry and backoff

```go
delay := base // > 0
for attempt := 0; ; attempt++ {
	out, err := op(ctx)
	if err == nil {
		return out, nil
	}
	if ctx.Err() != nil {
		return nil, ctx.Err() // cancelled during op: report the cancel, don't retry
	}
	if !retryable(err) || attempt >= maxRetries {
		return nil, err
	}
	select {
	case <-time.After(delay + rand.N(delay/2+1)): // jitter, math/rand/v2
	case <-ctx.Done():
		return nil, ctx.Err()
	}
	delay = min(delay*2, maxDelay) // uncapped doubling overflows Duration
}
```

Test it inside `synctest.Test`, where `time.After` runs on a fake clock, rather than by injecting a clock interface.

## Tooling

### go.mod

```
module github.com/you/app

go 1.27

require golang.org/x/sync v0.23.0

tool golang.org/x/tools/cmd/stringer
```

- The `go` directive gates language features and `go fix` rewrites; the `toolchain` line, which `go get toolchain@…` manages, picks the exact toolchain.
- The module path is part of the API: changing it breaks every importer.
- A dependency prefers `golang.org/x/…` and established modules.
- `go mod why <mod>` says why a dependency is in the graph; `go list -m -u all` lists upgrades.
- `go get -tool <pkg>` adds a `tool` line; `go tool <name>` runs that pinned version; `go install tool` installs all of them.
- Since 1.27, `go mod tidy` on a `go 1.27` module keeps at most two `require` blocks, direct and indirect.

### Linting

`gofmt` output is the format; there is no style config. `.golangci.yml` v2 starts with `version: "2"`. The `standard` default set is `errcheck`, `govet`, `ineffassign`, `staticcheck`, and `unused`; v2 merged `gosimple` and `stylecheck` into `staticcheck`, and moved `gofmt`/`goimports` to a `formatters` section run by `golangci-lint fmt`. A `//nolint:name // reason` names its linter and says why. The aggregate does not run the race detector or check your architecture; know which linters are on.

### Layout

| Size | Shape |
|---|---|
| One small binary | `main.go` and a few files at the root |
| Reusable logic | Packages by responsibility (`store/`, `auth/`), `main.go` only wires them |
| Several binaries or a private boundary | `cmd/<name>/main.go` each; `internal/` for what other modules must not import |

Split a package by what it provides, not by kind (`models.go`, `handlers.go`). An external test package (`package foo_test`) breaks a test-only import cycle.

## Testing

### Shape

[templates/example_test.go](templates/example_test.go) shows the table, a helper, a concurrency test, a `synctest` test, a benchmark, a fuzz target, and an example. Finer points:

- `t.Fatal` calls `runtime.Goexit`; from a goroutine the test started, it does not stop the test (`go vet`'s `testinggoroutine` flags it).
- `t.Cleanup` runs after the test and its subtests, even after `t.Fatal`; a `defer` in a helper runs when the helper returns.
- Golden files: compare output to `testdata/<name>.golden`, rewritten behind an `-update` flag.
- `package foo_test` tests the public API as a caller does; internal tests in `package foo` are for invariants the API cannot reach.

### Concurrency in tests

- Drive a concurrent type from many goroutines under `-race`; the race detector sees only paths that run. In CI it costs roughly 5–10× memory and 2–20× time.
- `synctest.Test(t, func(t *testing.T) { … })` runs the body in a bubble with a fake clock that advances only when every goroutine in it is durably blocked; `synctest.Wait()` waits for that state. Timeouts, tickers, and backoff are then tested instantly and deterministically.
- A flake is a defect: reproduce with `go test -race -count=20 -run 'TestX/case'`, never paper over it with a retry or `t.Skip`.

### Benchmarks and fuzzing

- `b.Loop()` resets the timer on its first call and stops it when it returns false, so setup before the loop is not measured and `b.ResetTimer()` is redundant. It keeps loop-body results alive, so no sink variable is needed. Never make `b.N` the loop bound in a `b.Loop()` benchmark; reading it after the loop is fine.
- A single run is noise: `go test -bench=. -count=10 > new.txt`, then `benchstat old.txt new.txt`.
- `go test` runs the fuzz seed corpus (`f.Add`); `go test -fuzz=FuzzX` mutates until failure and saves the failing input under `testdata/fuzz/`, where it stays a regression test. Assert a property, or that the code does not panic.

## Sources

| Question | Authority |
|---|---|
| Language behavior: conversions, method sets, `range`, zero values | The spec, <https://go.dev/ref/spec>; local copy `$(go env GOROOT)/doc/go_spec.html` |
| Idiom | Effective Go, <https://go.dev/doc/effective_go> (predates generics and modules) |
| The review bar: naming, error strings, context, interfaces | Go Code Review Comments, <https://go.dev/wiki/CodeReviewComments>; Google Go Style Guide, <https://google.github.io/styleguide/go/> |
| A stdlib symbol and its contract | <https://pkg.go.dev/std>; `go doc <pkg>.<sym>` locally |
| Which version added it | Release notes, <https://go.dev/doc/go1.NN>; `rg <symbol> $(go env GOROOT)/api/` |
| A `go` command, vet analyzer, or `go fix` modernizer | `go help <cmd>`, `go tool vet help`, `go tool fix help` |
| A golangci-lint linter or option | <https://golangci-lint.run/> |

When unsure what the compiler or vet does, reproduce it in a scratch module before stating it.
