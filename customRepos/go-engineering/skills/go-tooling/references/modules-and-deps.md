# Modules and dependencies

Source: go.dev/ref/mod, the `go` command docs, and the 1.24–1.27 release notes, verified 2026-08.

## Initialize

```bash
go mod init example.com/app   # module path = how the module is imported/fetched
```

The module path is the canonical import prefix — usually the repository URL (`github.com/you/app`). It
is lower-case, stable, and part of your API: changing it breaks every importer.

## `go.mod` anatomy

```
module github.com/you/app

go 1.24                        // language/version contract — pin to your support floor

require (
	github.com/x/y v1.4.2
	golang.org/x/sync v0.10.0
)

tool github.com/x/linter       // 1.24: tracked dev tool, run via `go tool linter`
```

- **The `go` directive** decides which language features compile and how the toolchain behaves. Pin it;
  do not float. A separate `toolchain` line (managed automatically) selects the exact toolchain to build
  with.
- **`require`** lists direct and indirect dependencies with minimum versions. `go` uses Minimal Version
  Selection — the lowest version satisfying all constraints, for reproducibility.

## Keep it honest: `go mod tidy`

```bash
go mod tidy      # add missing requires, drop unused, sync go.sum
```

Run before every commit. On modules with **`go 1.27` or later**, `tidy` also consolidates duplicate
`require` blocks into the standard two-block layout (direct + indirect). `go.sum` records cryptographic hashes of each dependency for verification —
`go mod verify` checks them, `go mod download` fetches them. A `go.mod`/`go.sum` diff after `tidy` in CI
means someone committed an inconsistent module.

## Adding and inspecting dependencies

```bash
go get github.com/x/y@v1.5.0     # add or upgrade to a specific version
go get github.com/x/y@latest     # to the latest release
go get -u ./...                  # upgrade dependencies of the current packages
go mod why github.com/x/y        # explain why a dependency is in the graph
go list -m -u all                # show available upgrades
```

## Dev tools: `tool` directives (Go 1.24)

Before 1.24, dev tools (linters, code generators) were pinned via a `tools.go` file with blank imports —
a workaround. Now:

```bash
go get -tool github.com/x/linter    # adds a `tool` directive to go.mod
go tool linter ./...                # runs the pinned version
go install tool                     # installs all tracked tools to GOBIN
```

This pins the tool version in `go.mod` so every developer and CI runs the same one. Prefer it over global
`go install …@latest`.

## Dependency hygiene

- **Stdlib first.** `slices`, `maps`, `cmp`, `errors`, `context`, `encoding/json`, `net/http` cover an
  enormous amount. Check `go doc` before adding a module.
- **Prefer well-known, maintained modules** (`golang.org/x/…`, established projects) over a fresh
  single-maintainer package. Every dependency is code you ship and a `go.sum` line you maintain.
- **Minimize the graph.** A dependency that pulls twenty transitive deps for one function is a poor
  trade; sometimes the fifteen-line stdlib version wins.

## Vendoring — only when required

`go mod vendor` writes a `vendor/` tree used instead of the module cache. Modern module verification
(proxy + `go.sum`) already gives reproducible builds, so vendor only for an offline/air-gapped build
environment or a supply-chain policy that demands the source in-tree. Otherwise it is noise.
