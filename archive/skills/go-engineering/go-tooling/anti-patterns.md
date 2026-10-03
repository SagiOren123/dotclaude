# go-tooling Anti-Patterns

Each is a setup that "works on my machine" and breaks a teammate, CI, or the next upgrade.

## A floating or omitted `go` directive

```
// go.mod
module example.com/app
// ← no `go` line, or `go 1` — the toolchain guesses, and language features are unpredictable
```

The `go` directive is the language/version contract — it decides whether loop variables are
per-iteration (1.22), whether range-over-func compiles (1.23), whether `tool` directives work (1.24).
Pin it to the floor you actually support (`go 1.24`), and let the `toolchain` line (managed by
`go get go@…`) handle the exact toolchain.

## Committing without `go mod tidy`

```
$ go build ./...        # works locally, because your module cache has the deps
# …but go.mod is missing a require, or has stale ones — CI's clean checkout fails
```

`go mod tidy` reconciles `go.mod`/`go.sum` with the real imports. Run it before committing; a `go.mod`
diff after `tidy` in CI is a failure. An untidy module builds for you and breaks on a fresh clone.

## Fighting `gofmt`

```go
// carefully hand-aligned columns, or tabs-to-spaces "because it looks better"
```

There is no custom Go style and no gofmt config — its output *is* the format, enforced by `gofmt -l .`
in CI. Any energy spent aligning code by hand is wasted the moment someone runs the formatter. Configure
your editor to `goimports` on save and stop thinking about it.

## Assuming `go build` runs `vet`

```
$ go build ./...        # green
# …ships a bad printf verb, a copied lock, a lost context cancel — build never checked
```

`go build` does *not* run `go vet`. `go test` runs a subset, but not the full set. Run `go vet ./...` as
its own explicit gate. Treating a green build as a green vet is how vet-class bugs reach production.

## Installing tools globally instead of tracking them

```
$ go install github.com/x/linter@latest   # ← version drifts per developer machine
```

A globally installed tool is a different version on every machine and invisible to CI. On 1.24+, track
dev tools with `tool` directives (`go get -tool github.com/x/linter`), so `go tool linter` runs the
version pinned in `go.mod`. Reproducible for everyone.

## `pkg/` and `cmd/` and `internal/` on a 200-line program

```
myapp/
  cmd/myapp/main.go
  internal/app/app.go
  pkg/util/util.go     # ← ceremony a tiny program does not need
```

The standard layout is for programs whose size earns it. A small tool is `main.go` plus a couple of
packages at the root. Reach for `cmd/` when there is a *second* binary, `internal/` when there is a real
private boundary to enforce, and never create a `pkg/util`. Structure follows size, not aspiration.

## Vendoring by default

```
$ go mod vendor        # ← a vendor/ tree nobody reads, bloating every diff
```

Modules with a proxy and `go.sum` verification already give reproducible builds. Vendor only when the
deploy or build environment genuinely cannot reach the network (an air-gapped CI, a strict supply-chain
policy). Otherwise it is a large, noisy directory that goes stale.
