---
name: go-reference
description: Canonical reference for the Go language, standard library, and toolchain — the Go spec, Effective Go, the standard library docs, the load-bearing proposals, and the go/gofmt/vet/golangci-lint option refs. A lookup surface the other Go skills cite rather than a workflow. Use when you need the exact, authoritative wording of a Go rule: what the spec guarantees, how a stdlib package behaves, which version a feature landed in, or what a tool's flag does.
---

# Go Standards Reference

The rules are in `~/gitClones/dotclaude/customRepos/go-engineering/CLAUDE.md`. This is the shared
foundation for `go-idioms`, `go-errors`,
`go-concurrency`, `go-tooling`, and `go-testing`. Those skills duplicate the short checklist they need;
this is where the full text and the source citations live.

## Reference files

| File | Covers |
|---|---|
| [`references/spec-and-guides.md`](references/spec-and-guides.md) | The Go spec, Effective Go, the Google Go Style Guide, and *Go Wiki / CodeReviewComments* — which document is authoritative for what, and the version each feature landed in |
| [`references/stdlib.md`](references/stdlib.md) | The standard-library packages worth reaching for first: `errors`, `context`, `sync`, `io`, `slices`, `maps`, `cmp`, `encoding/json`, `time`, `testing` |
| [`references/tooling-index.md`](references/tooling-index.md) | `go` subcommands, `gofmt`/`goimports`, `go vet`, `golangci-lint`, the race detector — the canonical option/command references, and what each tool owns |

## The sources, and what each is authoritative for

They overlap but do not conflict, because each owns a different question.

**The Go Programming Language Specification** (go.dev/ref/spec) is authoritative for *language behavior* —
what a statement means, how types convert, what a keyword guarantees. When behavior is in question, the
spec and the compiler win. It is short and readable; cite it over memory for assignability, method sets,
and evaluation order.

**Effective Go** (go.dev/doc/effective_go) is authoritative for *idiom* — how experienced Go is written,
not merely what compiles. It is where "accept interfaces, return structs" and the zero-value philosophy
come from. It predates generics and modules, so pair it with the current *What's New* pages for anything
recent.

**Go Code Review Comments** (go.dev/wiki/CodeReviewComments) and the **Google Go Style Guide**
(google.github.io/styleguide/go) are authoritative for *the review bar* — the specific things a Go
reviewer flags: error strings, receiver names, context placement, package naming. Cite these for "why
was this flagged."

**The package docs** (pkg.go.dev) are authoritative for *stdlib and dependency behavior* — the contract
of every exported symbol, and the version it appeared in. `go doc <pkg>.<sym>` is the local copy.

## Three things people state wrong from memory

**Loop variables are per-iteration since Go 1.22 — the old capture bug is gone.** `for i := range xs { go
func(){ use(i) }() }` now closes over a fresh `i` each iteration. Do *not* keep adding `i := i` shadow
lines on a 1.22+ module; they are dead. See [`references/spec-and-guides.md`](references/spec-and-guides.md).

**`nil` is not one thing — a nil interface is not a nil pointer.** An interface holding a `(*T)(nil)` is
non-nil (`i != nil` is true) because it carries a type. Returning a typed nil pointer as an `error` is the
classic "why is my err != nil" bug. See [`references/stdlib.md`](references/stdlib.md).

**`go vet` is not part of `go build` — but it *is* part of `go test`.** A plain build will not catch a bad
printf verb; `go test` runs a subset of vet first. Run `go vet ./...` explicitly as its own gate. See
[`references/tooling-index.md`](references/tooling-index.md).

## Verify

A claim in another skill traces here, and a claim here traces to a URL or a `go doc` invocation. If a
reference cites the spec or a package page, the version and the behavior are checkable against that
source — do not describe a builtin, a stdlib function, or a tool flag from memory when the reference names
its source.
