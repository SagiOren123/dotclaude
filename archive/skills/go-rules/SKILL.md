---
name: go-rules
description: "Non-negotiables for any Go code: errors and wrapping, interfaces and zero values, goroutines/context/channels, table tests and -race, go.mod, gofmt/vet/go fix/golangci-lint, and spec/stdlib lookups. Load before writing, changing, fixing, or reviewing it, including a snippet in a chat answer."
---

# Go Engineering

Non-negotiable means you never drop one of these rules on your own judgement. Where the project's own config, its CLAUDE.md, or the user says otherwise, follow that and name the rule you are departing from.

**Scope: the Go language, its standard library, and its standard toolchain.** Web frameworks and their routing are out; these rules hold in a CLI, a library, a data pipeline, or a service.

Each section links its part of [reference.md](reference.md), which holds the reasons, worked examples, and the standard idioms left out here, which bind as rules too; read that part before writing or reviewing code its section covers, and when a case is borderline. Before stating a version, a spec guarantee, or a tool flag as fact, check it against [Sources](reference.md#sources).

## Baseline

- **Go 1.27** is current (`go version` says what runs here). A new module pins `go 1.27`; an existing one is written for its own `go` directive, and a feature newer than it waits for a bump. `go vet`'s `stdversion` check flags stdlib symbols too new for the directive.
- **No pre-1.22 shims.** Loop variables are per-iteration, so `i := i` and `tc := tc` are dead code ([version table](reference.md#versions)).
- **Write the current form.** `go fix` rewrites old forms (`interface{}`, `sort.Slice` on basic types, `wg.Add`/`Done`, `errors.As`, 3-clause loops) to what the directive allows ([why](reference.md#go-fix)).

## Code

[reference: Code](reference.md#code)

- **Accept the narrowest interface, return the concrete type.** The interface lives in the consumer, holds only the methods it calls, and exists only when a caller substitutes the value (a test double, a second implementation). No producer-side interface "for mocking" ([example](reference.md#interfaces)).
- **The zero value is ready to use**, or a `New…` constructor is the only way to a valid value. Never a zero value that reads but panics on write (a nil map).
- **Return a literal `nil` error**, never a typed nil pointer through an `error` return ([why](reference.md#versions)).
- **A writer's `Close` error is joined into the named return** ([how](reference.md#defer)). No `defer` in a loop: move the body into a function.
- **Know when slices and maps alias.** A sub-slice and an `append` may share the caller's backing array; `slices.Clone`/`maps.Clone`, or `s[a:b:b]`, when the caller must not see the change ([aliasing](reference.md#slices-and-maps)).
- **An `http.Response.Body` is drained (`io.Copy(io.Discard, …)`) and closed**, or the connection is not reused.

## Errors

[reference: Errors](reference.md#errors)

- **Every returned error is handled where it is returned**: checked, wrapped and returned, or discarded with `_ =` and a comment saying why. No empty `if err != nil {}`.
- **Wrap with context, choosing `%w` or `%v` on purpose.** `%w` makes the cause part of your API; `%v` hides it. Context names the operation and its key inputs, never "error" or "failed" (`fmt.Errorf("load config %q: %w", path, err)`).
- **Inspect with `errors.Is` (sentinels) and `errors.AsType[*E]` (1.26+; `errors.As` below that)**, never by comparing `err.Error()` text.
- **Expose the least**: a plain wrapped error by default; a sentinel `var ErrX = errors.New(…)` only when callers branch on it; a `…Error` struct only when callers need its fields. Each exported one is a permanent promise ([choosing](reference.md#sentinel-or-typed)).
- **Handle each error once.** Return it with context, or log it at the top boundary (`main`, the handler, the worker loop), never both.

## Concurrency

[reference: Concurrency](reference.md#concurrency)

- **Every goroutine has a known stop and a joiner.** Before `go`, name how it ends (cancelled context, closed channel, finished work) and what waits for it: `wg.Go` (1.25+), `errgroup`, or a result channel. Fan-out is bounded (`errgroup.SetLimit`, a fixed worker set, [templates/worker_pool.go](templates/worker_pool.go)).
- **Each shared field has one owner or one mutex.** It is either touched by one goroutine and handed over by channel, or guarded by a mutex on every access. A type holding a mutex has pointer receivers and is never copied. Atomics only for a single independent value.
- **A wait is cancellable.** A loop that can block selects on `ctx.Done()`; retry backoff is a `select` on a timer and `ctx.Done()`, never `time.Sleep`; it is capped, and `ctx.Err()` is checked before an error is retried ([retry](reference.md#retry-and-backoff)).
- **`go test -race` decides.** A reported race is undefined behavior: fix it, never argue with it.

## Tooling

[reference: Tooling](reference.md#tooling)

- **One module per repo**, its path the import path it is fetched by. Vendor only when the build environment is offline.
- **Dev tools are `tool` directives** (`go get -tool …`, run with `go tool …`), not a `tools.go` blank import or a global `go install …@latest`. golangci-lint is the exception: it comes from its release binary, as its docs advise.
- **`golangci-lint` v2 with one `.golangci.yml` at the module root**, started from [templates/.golangci.yml](templates/.golangci.yml).
- **Layout follows size.** Flat until there is a second binary (`cmd/<name>/`) or a real private boundary (`internal/`); no reflexive `pkg/`. `main` only wires flags, config, and dependencies.

## Testing

[reference: Testing](reference.md#testing), [templates/example_test.go](templates/example_test.go). Language-neutral test rules are the `testing` skill's.

- **Table-driven with `t.Run(tc.name, …)`**, one behavior per row, error rows included and checked with `errors.Is`/`errors.AsType`.
- **Standard `testing` with `got`/`want` messages**; `go-cmp`'s `cmp.Diff` for structs. No assertion DSL.
- **`t.Helper()` opens every helper**; teardown is `t.Cleanup`, temp files `t.TempDir()`, contexts `t.Context()`.
- **`t.Fatal` only on the test goroutine** and only when the rest of the test is meaningless; otherwise `t.Error`.
- **`t.Parallel()` only for rows that share no mutable state.**
- **No `time.Sleep` to synchronize.** Code that waits on time or goroutines is tested inside `synctest.Test` (1.25+); otherwise a channel or `WaitGroup`.
- **Benchmarks use `for b.Loop()`** (1.24+) with `b.ReportAllocs()`, compared with `benchstat`. Parsers get a fuzz target; non-obvious exported functions get an `Example` with `// Output:`.

## Gate

These must pass:

```bash
test -z "$(gofmt -l .)"
go mod tidy -diff
go fix -diff ./...
go vet ./...
golangci-lint run
go test -race ./...
```

A gate tool that is not installed here is reported as not run; ask before installing it.

A snippet in a chat answer has no module: when you can, put it in a scratch module and run `gofmt -l`, `go vet`, and `go test -race` there; check it against the rules either way.

## Review

For someone else's Go, or your own diff before calling it done:

1. Grep the diff for `panic(`, `recover(`, `_ =`, `//nolint`, `interface{}`, `context.Context` as a struct field, `.Error() ==`, `strings.Contains(err.Error()`, `time.Sleep`, and `go func`. Each hit is gone or carries a comment that justifies it; each `go func` has a named stop and joiner.
2. Walk every rule in each section the diff touches, here and in its reference.md part. Each finding names the rule and the line.

Done when every grep hit is resolved, every touched section has been walked, and, for your own change, the Gate passes.
