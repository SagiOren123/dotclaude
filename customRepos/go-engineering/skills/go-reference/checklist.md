# go-reference Checklist

Use this when citing a Go rule in review or in another skill — the claim must trace to a source, not to memory.

- [ ] **Behavior claim → the spec.** Anything about conversions, method sets, `nil`, evaluation order, or what a keyword does cites go.dev/ref/spec, not folklore.
- [ ] **Idiom claim → Effective Go or the review comments.** "This is how Go is written" cites go.dev/doc/effective_go or go.dev/wiki/CodeReviewComments — and is checked against a current version if it predates generics/modules.
- [ ] **Stdlib claim → pkg.go.dev / `go doc`.** The contract and the since-version of an exported symbol come from the package docs, verified with `go doc <pkg>.<sym>` locally.
- [ ] **Version claim is dated.** "Landed in 1.22" / "1.23" is stated with the version, and gated behind a note if the module floor is older.
- [ ] **Tool-flag claim → the tool's own reference.** What `go vet`, `gofmt`, or a `golangci-lint` linter does comes from that tool's docs, not an assumption about the bundle.
- [ ] **The three memory traps are checked** — per-iteration loop vars (1.22+), nil-interface-vs-nil-pointer, and vet-not-in-build — before repeating any of them.
