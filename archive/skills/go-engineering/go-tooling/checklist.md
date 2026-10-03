# go-tooling Checklist

- [ ] **One `go.mod` with a full module path** (the import path it's fetched by) and a pinned `go` directive — not a floating version.
- [ ] **`go mod tidy` leaves no diff** — `go.mod`/`go.sum` match the actual imports; run before every commit.
- [ ] **`gofmt -l .` is empty** — everything formatted; `goimports` manages imports. No custom format config (there is none).
- [ ] **`go vet ./...` is clean** — run as its own gate, not assumed from `go build`.
- [ ] **`golangci-lint run` is clean** — one `.golangci.yml` at the root, staticcheck + errcheck + govet enabled at minimum.
- [ ] **`go build ./...` compiles and `go test -race ./...` passes** — both in CI.
- [ ] **Standard library checked before adding a dependency** — `slices`/`maps`/`errors`/`context` cover a lot; every dep is a maintained `go.sum` line.
- [ ] **Dev tools tracked with `tool` directives** (1.24) — `go get -tool`, not a `tools.go` blank-import hack, and not "install it globally."
- [ ] **Layout matches size** — flat for small; `cmd/<bin>/` and `internal/` only when multiple binaries or a real public/private boundary exist.
- [ ] **No `GOPATH`-era assumptions** — modules everywhere; no vendoring unless the deploy target demands an offline build.
- [ ] **The six CI commands are wired** — `tidy` (no diff), `gofmt -l`, `vet`, `golangci-lint`, `build`, `test -race`.
