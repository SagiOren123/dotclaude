# Sentinel errors vs typed errors

Source: go.dev/blog/go1.13-errors and the Google Go Style Guide, verified 2026-07.

The question is always: **what does the caller need to do with this error?**

## Sentinel — the caller only branches on it

A package-level value the caller compares against with `errors.Is`. Use it when the only question is
"which condition was this?" and there is no extra data to carry.

```go
package store

var (
	ErrNotFound  = errors.New("not found")
	ErrConflict  = errors.New("conflict")
)

func (s *Store) Get(id string) (*Item, error) {
	…
	return nil, fmt.Errorf("get %s: %w", id, ErrNotFound)  // wrap the sentinel with context
}
```

- Name them `Err…`, declare at package level, document them as part of the API.
- Callers branch: `if errors.Is(err, store.ErrNotFound) { … }`.
- The cost: an exported sentinel is a permanent API commitment — callers will depend on it.

## Typed — the caller needs data off the error

A struct implementing `error`. Use it when the caller needs *fields* — the offending value, a code, a
retryable flag.

```go
type ValidationError struct {
	Field string
	Value any
}

func (e *ValidationError) Error() string {
	return fmt.Sprintf("invalid %s: %v", e.Field, e.Value)
}
```

- Name the type `…Error`; usually returned as `*ValidationError` (pointer receiver on `Error`).
- Callers extract with `errors.As`:

```go
var verr *ValidationError
if errors.As(err, &verr) {
	http.Error(w, verr.Field+" is invalid", http.StatusBadRequest)
}
```

- A typed error can *also* match a sentinel via a custom `Is` method, if both branching and data matter.

## Choosing

| The caller wants to… | Use |
|---|---|
| Ask "was it not-found / already-exists / timed-out?" | **Sentinel** (`errors.Is`) |
| Read the field / code / retry-after off the error | **Typed** (`errors.As`) |
| Neither — just report it up | Plain `fmt.Errorf` with context, no exported error |

Default to the *least* exposed option. Most errors are neither a sentinel nor a typed error — they are
just `fmt.Errorf("context: %w", err)` on the way up, and only the top boundary formats them. Reach for a
sentinel or a type only when a caller genuinely needs to make a decision from the error.

## The API-surface cost

Every exported sentinel and every exported error type is a promise. Once a caller writes
`errors.Is(err, ErrNotFound)`, you cannot stop returning `ErrNotFound` without breaking them. Wrapping a
dependency's error with `%w` similarly promotes *that* error into your API. Expose deliberately; hide with
`%v` when the cause is an implementation detail.
