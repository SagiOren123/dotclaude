---
name: go-rules
description: "Non-negotiables for any Go code. Load before writing, changing, or reviewing it."
---

# Go Engineering

Non-negotiables for any Go code. These are defaults, not overrides: where the project's own config, its CLAUDE.md, or the user says otherwise, follow them and name the rule you are departing from.

**Scope: the Go language, its standard library, and its standard toolchain.** Web frameworks and their
routing/middleware live in their own packages; this one is language-core and framework-agnostic — as
true in a CLI, a library, a data pipeline, or a service.

## Baseline

- **Go 1.27** (current stable line, released Aug 2026) recommended; **1.22 is the floor** — that is where the loop variable
  became per-iteration (`for i := range xs { go f(i) }` is now safe) and where `for range n` over an
  integer landed. Write 1.22+ code; gate anything newer (range-over-func iterators are 1.23,
  `go tool` is 1.24) behind a version note. Every version fact above is sourced in
  `references/spec-and-guides.md` in the `go-reference` skill — change it there, not here.
- **`gofmt` output is the house style, full stop.** Not a preference, not negotiable, no per-project
  overrides. Code that is not `gofmt`-clean does not merge. Run `gofmt -l .` (or `goimports`); a
  non-empty listing is a failure.
- **`go vet ./...` is a gate, and it is not optional.** It is the compiler's second opinion — printf
  verbs, lost cancels, copied locks, bad struct tags. A `go vet` finding is a bug until proven a false
  positive, and a proven false positive is silenced with a narrow `//nolint`-style suppression, not by
  ignoring the whole check.
- **An unchecked `error` is a bug you have not diagnosed yet.** Every returned `error` is handled where
  it is returned — checked, wrapped with context, or explicitly and *commentedly* discarded (`_ =`).
  Never `if err != nil { }` with an empty body, never assign to `_` without a reason.
- **Modules, not `GOPATH`.** One `go.mod` per module, a tidy `go.sum`, and `go mod tidy` run before every
  commit. No vendoring unless the deploy target demands it.

## Idioms

- **Return errors, do not panic.** `panic` is for programmer bugs and truly-unrecoverable state, never
  for expected failure. A library that panics on bad input is broken; return an `error` and let the
  caller decide. `recover` only at a well-defined boundary (a request handler, a worker loop), never as
  general flow control.
- **Accept interfaces, return structs.** A function takes the narrowest interface it actually uses (often
  one method) and returns a concrete type. Define the interface **in the consumer**, not beside the
  implementation — the consumer owns the abstraction it needs.
- **The zero value should be useful.** Design structs so the zero value is a valid, ready-to-use state
  (`sync.Mutex`, `bytes.Buffer`) rather than requiring a constructor to avoid a nil-panic. When a
  constructor is unavoidable, name it `New…` and make it the only way to a valid value.
- **`defer` for cleanup, at the point of acquisition.** Open then `defer close` on the next line, so the
  release is impossible to forget on any return path. Know that `defer` runs at *function* exit — a
  `defer` inside a loop accumulates until the function returns.
- **Short, lower-case package names; exported names carry the weight.** `http`, not `httputil_helpers`.
  No stutter (`http.Server`, not `http.HTTPServer`). Exported identifiers get doc comments that start
  with the identifier's name.

## Errors

- **Wrap with `%w` to preserve the chain; inspect with `errors.Is`/`errors.As`.** Add context at each
  layer (`fmt.Errorf("loading config: %w", err)`), and never compare error strings — match sentinels
  with `errors.Is` and typed errors with `errors.As`.
- **Sentinel errors (`var ErrNotFound = errors.New(…)`) for conditions callers branch on; typed errors
  for conditions callers need data from.** A caller that only asks "was it not-found?" wants a sentinel;
  one that needs the offending field wants a struct implementing `error`.
- **Handle each error once.** Either log it or return it — not both. Wrapping-and-returning is handling;
  logging-and-returning double-reports and scatters the same failure across the log.

## Concurrency

- **A goroutine must have a known lifetime and a way to stop.** Never start one you cannot join or
  cancel. `context.Context` is the standard stop signal — take `ctx` as the first parameter, thread it
  through, and select on `ctx.Done()`.
- **`context.Context` is a parameter, never a struct field.** It flows down the call tree per-request; it
  is not stored, not put in a struct, not passed as `nil` (`context.TODO()` if you genuinely have none
  yet).
- **Share memory by communicating, or guard it with a mutex — pick one and be consistent.** A field
  touched by more than one goroutine is either owned by a single goroutine and reached via channels, or
  protected by a `sync.Mutex`/`sync.RWMutex` on every access. `go test -race` is the arbiter.
- **`go test -race` in CI is the contract.** A data race is undefined behavior, not a performance note.
  The race detector run is part of the suite, not an occasional check.

## Tooling

- **`go build ./...` and `go vet ./...` clean; `gofmt`/`goimports` applied; `golangci-lint` as the
  aggregate linter.** One config (`.golangci.yml`) at the module root, not scattered per-package settings.
- **`go.mod`/`go.sum` are the single dependency surface** — `go mod tidy` keeps them honest. Pin the Go
  version with the `go` directive; use the standard library before adding a dependency.
- **Standard project layout only when the size earns it.** A small module is flat (`main.go`, a handful
  of packages); reach for `cmd/` and `internal/` when there are multiple binaries or a real
  public/private boundary — not by reflex.

## Testing

- **Table-driven tests with `t.Run` subtests**, one behavior per row, descriptive row names. The standard
  `testing` package and `got`/`want` comparison; reach for a helper only when the diff is unreadable.
- **`t.Parallel()` where tests are independent, and `go test -race ./...` runs them.** A test that shares
  state with another is a bug in the test. Capture the range variable is no longer needed on 1.22+, but
  the parallelism must still be real, not decorative.
- **`t.Helper()` in every assertion helper, `t.Cleanup` for teardown, `testing.TB` for shared setup.**
  Benchmarks (`Benchmark…`, `b.ResetTimer`, `b.ReportAllocs`) and fuzz targets (`Fuzz…`) live beside the
  tests they measure.

## Where the reasoning lives

Rules above are terse on purpose. The authority and the exact wording behind each:

| Need | Skill |
|---|---|
| Look up the exact standard — the spec, Effective Go, a stdlib package, a tool's flags | the `go-reference` skill |
| Idioms — interfaces, zero values, `defer`, slices/maps, naming, package layout | the `go-idioms` skill |
| Errors — `%w` wrapping, `errors.Is`/`As`, sentinel vs typed, handle-once | the `go-errors` skill |
| Concurrency — goroutine lifetimes, channels, `context`, `sync`, the race detector | the `go-concurrency` skill |
| Toolchain — modules, `gofmt`/`vet`, `golangci-lint`, project layout | the `go-tooling` skill |
| Testing — table-driven subtests, parallel + race, benchmarks, fuzzing | the `go-testing` skill |
