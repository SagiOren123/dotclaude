# Formatting and linting

Source: the `gofmt`/`vet` docs and golangci-lint.run, verified 2026-07.

## `gofmt` / `goimports` — the format is fixed

- **`gofmt` output is the one true style.** No config, no options that change layout, no per-project
  overrides. This is a deliberate Go design decision that ended all formatting debate.
- **`gofmt -l .`** lists files that are not formatted — must be empty in CI. **`gofmt -w .`** rewrites in
  place.
- **`goimports`** (golang.org/x/tools/cmd/goimports) = `gofmt` + import management: adds missing imports,
  removes unused, groups standard/third-party/local. Use it as the format-on-save tool; it is a strict
  superset of `gofmt`.

## `go vet` — the compiler's second opinion

Run **`go vet ./...`** as its own gate (it is *not* part of `go build`; `go test` runs only a subset).
It catches, among others:

- `printf` verb/argument mismatches (`%d` with a string).
- `context.WithCancel`/`WithTimeout` whose `cancel` is never called (lost cancel).
- Locks copied by value (`copylocks`).
- Struct tags that don't parse.
- Unreachable code, and (with the shadow pass) a shadowed `err`.

A vet finding is a bug until proven a false positive; silence a genuine false positive narrowly, never by
skipping the check.

## `golangci-lint` — the aggregate linter

One binary runs many linters over one config at the module root:

```yaml
# .golangci.yml
linters:
  enable:
    - staticcheck   # the SA* checks — highest-signal bug finder
    - errcheck      # enforces the unchecked-error rule
    - govet         # runs vet as part of the pass
    - ineffassign   # assignments that are never used
    - revive        # style/lint (a faster golint successor)
    - gosec         # security issues
```

- **staticcheck** is the member that earns its keep — its `SA` checks find real bugs (impossible type
  assertions, misuse of stdlib, deadlock patterns).
- **errcheck** makes the "handle every error" rule mechanical.
- Run **`golangci-lint run`**; keep the config at the root (one config, not per-package). Know which
  linters are enabled — the default set is a decision, not "everything."

## Wiring it up

A pre-commit hook and a CI job run the same commands so local and CI agree:

```bash
gofmt -l .            # must print nothing
go vet ./...
golangci-lint run
go build ./...
go test -race ./...
go mod tidy && git diff --exit-code go.mod go.sum   # tidy must be a no-op
```

Fail the build on any non-empty `gofmt -l`, any vet/lint finding, or a `go.mod` diff after `tidy`. That
sequence is the contract a reviewer relies on before reading the diff.
