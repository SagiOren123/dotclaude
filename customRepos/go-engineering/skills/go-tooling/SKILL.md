---
name: go-tooling
description: Set up a Go project on the standard toolchain — modules with a tidy go.mod/go.sum, gofmt/goimports formatting, go vet and golangci-lint as gates, and a project layout that matches the module's size. Use when asked to start or configure a Go project, set up modules or dependencies, wire gofmt/vet/golangci-lint, choose cmd/internal/pkg layout, pin the Go version, or replace GOPATH-era workflows.
---

# Go Tooling

Sets up a Go project the standard way: one module, a `go.mod` kept honest by `go mod tidy`, `gofmt`
output as the non-negotiable house style, `go vet` and `golangci-lint` as gates, and a layout that grows
from flat to `cmd/`+`internal/` only when the size earns it.

The rules are in `~/gitClones/dotclaude/customRepos/go-engineering/CLAUDE.md`. The authority is
`~/gitClones/dotclaude/customRepos/go-engineering/skills/go-reference/references/tooling-index.md`. This
skill is how to apply them.

## Start here

1. **One module, `go.mod` pinned and tidy.** `go mod init <module-path>`, a `go` directive pinning the
   version, and `go mod tidy` before every commit so `go.mod`/`go.sum` match the real imports.
   `references/modules-and-deps.md`.
2. **`gofmt`/`goimports` output is the house style — enforce it, don't debate it.** `gofmt -l .` must be
   empty in CI; `goimports` on save. No per-project format config exists, by design.
   `references/format-and-lint.md`.
3. **`go vet ./...` and `golangci-lint run` are gates.** `vet` is the compiler's second opinion;
   `golangci-lint` (with staticcheck + errcheck at minimum) is the aggregate linter, one
   `.golangci.yml` at the root. `references/format-and-lint.md`.
4. **Standard library before a dependency; a dependency before hand-rolling.** Check `slices`/`maps`/
   `errors`/`context` first; add a well-known module when the stdlib genuinely lacks it. Every dependency
   is a `go.sum` entry you maintain. `references/modules-and-deps.md`.
5. **Layout matches size.** Flat (`main.go` + a few packages) for a small program; `cmd/<bin>/` and
   `internal/` when there are multiple binaries or a real public/private boundary — not by reflex.
   `references/project-layout.md`.
6. **Check `anti-patterns.md`**, then run `checklist.md`.

## The decisions this skill exists to get right

| Question | Answer | Where |
|---|---|---|
| What is the module path? | The import path it will be fetched by (repo URL), lower-case | `references/modules-and-deps.md` |
| Which Go version in `go.mod`? | The floor you support; pin it, don't float | `references/modules-and-deps.md` |
| gofmt or a custom style? | gofmt — there is no custom style | `references/format-and-lint.md` |
| Which linters? | staticcheck + errcheck + govet at minimum, in one `.golangci.yml` | `references/format-and-lint.md` |
| Flat or `cmd/`+`internal/`? | Flat until multiple binaries or a public/private split earns the structure | `references/project-layout.md` |
| Vendor or not? | No, unless the deploy target requires an offline build | `references/modules-and-deps.md` |

## References

| File | Covers |
|---|---|
| `references/modules-and-deps.md` | `go mod init/tidy/why`, the `go` directive, `go get`, `tool` directives (1.24), `tidy` require consolidation (1.27), vendoring, dependency hygiene |
| `references/format-and-lint.md` | `gofmt`/`goimports`, `go vet`, `golangci-lint` config, the high-signal linters, pre-commit/CI wiring |
| `references/project-layout.md` | Flat vs `cmd/`/`internal/`/`pkg/`, package boundaries, `main` package, `doc.go`, when to split |

## Verify

A fresh clone builds, checks, and tests clean with the standard commands:

```bash
go mod tidy          # go.mod/go.sum match imports (no diff after)
gofmt -l .           # empty — everything formatted
go vet ./...         # clean
golangci-lint run    # clean
go build ./...       # compiles
go test -race ./...  # tests pass under the race detector
```

Wire those six into CI. A non-empty `gofmt -l`, a `go.mod` diff after `tidy`, or a `vet`/`golangci-lint`
finding fails the build — that is the test.
