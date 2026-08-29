# Toolchain — what each tool owns

The commands and their canonical references. Each owns a different job; know the boundary. Verified
against go.dev (2026-08).

## `go` — the build/test/module driver (go.dev/cmd/go)

- **`go build ./...`** — compile everything; the first gate. **`go run .`** — build-and-run (cached
  since 1.24).
- **`go test ./...`** — run tests; **runs a subset of `go vet` first**, so a bad printf verb fails the
  test. Since **1.27**, the **`stdversion`** vet check runs by default — flags stdlib symbols too new for
  the module's `go` directive. `-race`, `-run`, `-bench`, `-fuzz`, `-cover` are the flags that matter (see
  `go-testing`).
- **`go mod tidy`** — reconcile `go.mod`/`go.sum` with the actual imports; run before every commit. On
  **1.27+** modules, consolidates duplicate `require` blocks into at most two (direct + indirect).
  **`go mod download`**, **`go mod verify`**, **`go mod why`**.
- **`go get`** — add/upgrade a dependency; **`go get -tool`** (1.24) adds a `tool` directive.
  **`go tool`** (1.24) runs a module's tracked tools.
- **`go doc <pkg> <sym>`** — the local package docs; the offline pkg.go.dev. **`go doc pkg@version`** (1.27)
  queries a specific module version; **`-ex`** lists executable examples.
- **`go fix`** — applies modernizers; 1.27 adds `atomictypes`, `embedlit`, `slicesbackward`, `unsafefuncs`;
  renames `waitgroup` → `waitgroupgo`.

## `gofmt` / `goimports` — formatting (go.dev/cmd/gofmt)

- **`gofmt` output is the house style** — not configurable, not a preference. **`gofmt -l .`** lists
  files that are not formatted; a non-empty listing is a CI failure. **`gofmt -w .`** rewrites in place.
- **`goimports`** (golang.org/x/tools/cmd/goimports) is `gofmt` plus import management — adds missing
  imports, removes unused, groups stdlib/third-party. Prefer it as the editor-save formatter.

## `go vet` — the static checker (go.dev/cmd/vet)

- The compiler's second opinion: printf verb/arg mismatches, `context.WithCancel` cancels that never
  run, locks copied by value, struct tags that don't parse, unreachable code, shadowed `err` (with the
  shadow analyzer).
- **`go vet` is *not* part of `go build`** — a plain build will not catch a bad printf verb. Run
  **`go vet ./...`** as its own gate. `go test` runs a subset automatically.

## `golangci-lint` — the aggregate linter (golangci-lint.run)

- Runs many linters (staticcheck, govet, errcheck, ineffassign, gosec, revive, …) in one pass over one
  config. **`.golangci.yml`** at the module root — one config, not per-package.
- **`staticcheck`** is the highest-signal member (the SA checks catch real bugs); **`errcheck`** enforces
  the unchecked-error rule; **`gosec`** is the security pass.
- Run **`golangci-lint run`**; wire it as a pre-commit and CI gate alongside `go vet`.

## The race detector — `go test -race` (go.dev/doc/articles/race_detector)

- **`go test -race ./...`** instruments memory accesses and reports data races at runtime. A reported
  race is undefined behavior, not a style note.
- It only finds races on code paths that actually execute, so it is only as good as the test coverage of
  concurrent paths. Run it in CI; it costs roughly **5–10× the memory and 2–20× the time**, which is why
  it is a separate lane, not the default local build.

## Goroutine leak profile — `runtime/pprof` (1.27+)

- **`goroutineleak`** profile type (GA in 1.27; experiment in 1.26) reports goroutines permanently
  blocked on channels, mutexes, etc. Available via `runtime/pprof` and `/debug/pprof/goroutineleak`.
- Complements `-race`: races are undefined behavior; leaks are goroutines that can never make progress.
  Not exhaustive — globals and reachable primitives can hide leaks.

## What the bundle does *not* cover

`golangci-lint` with its default set is not "all checks." It does not enforce your architecture, does not
run the race detector (that is a test flag), and its enabled-linter set is a decision you make in
`.golangci.yml` — know which linters are on rather than assuming the aggregate covers everything.
