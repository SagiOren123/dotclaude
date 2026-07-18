---
name: go-errors
description: Handle Go errors to a consistent standard — errors are values, wrapped with %w to preserve the chain, inspected with errors.Is/As, and handled exactly once. Use when asked to add or fix error handling, wrap an error with context, choose between a sentinel and a typed error, decide whether to expose a wrapped error, stop comparing error strings, or design a package's error API.
---

# Go Errors

Produces error handling a Go reviewer trusts: the error is checked where it's returned, wrapped with
`%w` and context as it crosses layers, matched with `errors.Is`/`errors.As` rather than by string, and
handled once — logged or returned, not both.

The rules are in `~/gitClones/dotclaude/customRepos/go-engineering/CLAUDE.md`. The authority is
`~/gitClones/dotclaude/customRepos/go-engineering/skills/go-reference/` and go.dev/blog/go1.13-errors.
This skill is how to apply them.

## Start here

1. **Errors are values — return them, do not panic.** `panic` is for programmer bugs and unrecoverable
   state, never expected failure. A library that panics on bad input is broken. `references/handling-strategy.md`.
2. **Wrap with `%w` and context at each layer.** `fmt.Errorf("loading config %q: %w", path, err)` adds
   where-and-what while keeping the original reachable. Use `%v` instead of `%w` when you deliberately
   want to *hide* the inner error from callers. `references/wrapping-and-inspection.md`.
3. **Inspect with `errors.Is` (sentinels) and `errors.As` (typed) — never compare strings.**
   `errors.Is(err, ErrNotFound)`, `errors.As(err, &pathErr)`. `err.Error() == "not found"` is a bug.
   `references/wrapping-and-inspection.md`.
4. **Sentinel for a condition callers branch on; typed error for a condition callers need data from.**
   `var ErrNotFound = errors.New(…)` when the question is "was it not-found?"; a struct implementing
   `error` when the caller needs the offending field. `references/sentinel-vs-typed.md`.
5. **Handle each error once — log it or return it, not both.** Wrapping-and-returning *is* handling;
   also logging double-reports the same failure at every layer. `references/handling-strategy.md`.
6. **Check `anti-patterns.md`**, then run `checklist.md`. `templates/errors.go` is a starting error API.

## The decisions this skill exists to get right

| Question | Answer | Where |
|---|---|---|
| Return an error or panic? | Return — panic only for bugs / unrecoverable | `references/handling-strategy.md` |
| `%w` or `%v` in `fmt.Errorf`? | `%w` to expose the cause; `%v` to hide it | `references/wrapping-and-inspection.md` |
| How do I check which error this is? | `errors.Is` for sentinels, `errors.As` for types — never strings | `references/wrapping-and-inspection.md` |
| Sentinel or typed error? | Sentinel to branch on; typed when the caller needs data | `references/sentinel-vs-typed.md` |
| Log here or return? | Once — return with context, log at the top boundary only | `references/handling-strategy.md` |
| Should I wrap this? | Only if the cause is meant to be part of your API | `references/wrapping-and-inspection.md` |

## References

| File | Covers |
|---|---|
| `references/wrapping-and-inspection.md` | `fmt.Errorf`+`%w`, `%v` to hide, `errors.Is`/`As`/`Unwrap`/`Join`, custom `Is`/`As` methods |
| `references/sentinel-vs-typed.md` | `errors.New` sentinels, struct error types, when each fits, the API-surface cost of wrapping |
| `references/handling-strategy.md` | Errors-as-values vs panic/recover, handle-once, adding context, where the top boundary logs |

## Verify

`go vet ./...` clean (it flags several `%w`/printf mistakes) and the handling reads right:

```go
var ErrNotFound = errors.New("not found")

func (s *Store) Load(id string) (*Item, error) {
	row, err := s.db.Query(id)
	if err != nil {
		return nil, fmt.Errorf("store.Load %s: %w", id, err) // context + preserved chain
	}
	if row == nil {
		return nil, fmt.Errorf("store.Load %s: %w", id, ErrNotFound) // sentinel, wrapped
	}
	return parse(row)
}

// caller branches on the sentinel through the wrapping:
if errors.Is(err, ErrNotFound) { … }
```

Run `go vet ./...` and `golangci-lint run` (with `errcheck`). An unchecked error, a string comparison, a
double-log, or a `%w` that should be `%v` shows up here or in review — that is the test.
