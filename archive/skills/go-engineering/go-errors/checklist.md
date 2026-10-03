# go-errors Checklist

- [ ] **Every returned error is handled** — checked, wrapped-and-returned, or explicitly discarded with `_ =` *and a comment*; no `if err != nil {}` with an empty body.
- [ ] **Errors are returned, not panicked** — `panic` only for programmer bugs / unrecoverable state; no `panic` on expected failure like bad input or a missing file.
- [ ] **Wrapping uses `%w` and adds context** — `fmt.Errorf("doing X: %w", err)`; `%v` used only where hiding the cause is intentional.
- [ ] **Inspection is `errors.Is`/`errors.As`, never string comparison** — no `err.Error() == "…"` or `strings.Contains(err.Error(), …)`.
- [ ] **Sentinels are package-level `var Err… = errors.New(…)`**, named `Err…`; typed errors are structs with an `Error() string` method, named `…Error`.
- [ ] **The choice fits the caller** — sentinel where callers only branch; typed where callers need data off the error.
- [ ] **Each error is handled once** — not logged *and* returned; logging happens at the top boundary (handler / `main`), not at every layer.
- [ ] **Error strings are lower-case, no trailing punctuation** — `"connection refused"`, not `"Connection refused."`.
- [ ] **`context.WithCancel`/`WithTimeout` cancels are deferred** — `go vet` flags the lost cancel otherwise.
- [ ] **A wrapped cause is intended as API** — you only exposed it via `%w` because callers may legitimately `Is`/`As` it; otherwise `%v`.
- [ ] **`go vet ./...` clean and `errcheck` (via golangci-lint) passing.**
