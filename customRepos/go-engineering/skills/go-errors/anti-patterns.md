# go-errors Anti-Patterns

Each reads as reasonable and passes a casual review. Each hides a failure or breaks a caller.

## Comparing error strings

```go
if err.Error() == "not found" {          // ← brittle, and breaks the moment context is added
	return defaultItem
}
if strings.Contains(err.Error(), "timeout") { … }  // ← same bug, fancier
```

The string changes the instant someone wraps the error with context, and it is unsearchable. Match a
sentinel with `errors.Is(err, ErrNotFound)` or a type with `errors.As`. If the source does not export a
sentinel, that is a gap to fix in the source, not a reason to grep strings.

## Losing the chain with `%v` (or `%s`) when you meant to wrap

```go
return fmt.Errorf("loading config: %v", err)   // ← caller can no longer errors.Is this
```

`%v` flattens the error to text; `errors.Is`/`errors.As` can no longer see through it. Use `%w` when the
cause is meant to be inspectable. (The reverse is also a decision: `%v` is *correct* when you deliberately
want to hide the internal error from your API — but do it on purpose, not by habit.)

## Logging and returning the same error

```go
if err != nil {
	log.Printf("load failed: %v", err)   // ← logged here…
	return err                            // …and again at the caller, and again at main
}
```

Every layer logs the same failure, so one error becomes five log lines with no added information. Handle
it once: return it with context, and log only at the top boundary (the HTTP handler, the worker loop,
`main`) where you actually decide what to do.

## Swallowing the error

```go
data, _ := os.ReadFile(path)     // ← the _ hides a missing file, a permission error, everything
process(data)                    // …and now processes empty data
```

`Do not discard errors using _ variables` (Code Review Comments). If you truly must ignore one, assign
with a comment saying why (`_ = f.Close() // read-only, close error irrelevant`). An empty
`if err != nil {}` body is the same sin dressed up.

## Panicking on expected failure

```go
func LoadConfig(path string) *Config {
	b, err := os.ReadFile(path)
	if err != nil {
		panic(err)               // ← a missing config file is not a programmer bug
	}
	…
}
```

A missing file, bad input, or a failed request is an *expected* error — return it. `panic` is for
"this should be impossible" (a violated invariant) or truly unrecoverable state, and even then `recover`
belongs only at a defined boundary. A library that panics on ordinary failure cannot be used safely.

## Returning the underlying error when your contract wraps a sentinel

```go
// documented to return a wrapped ErrNotFound
func Fetch(id string) (*Item, error) {
	item, err := cache.Get(id)
	if err != nil {
		return nil, err          // ← leaks cache's error type; callers' errors.Is(…, ErrNotFound) breaks
	}
	…
}
```

If your API says it returns `ErrNotFound`, wrap to that sentinel (`fmt.Errorf("%q: %w", id, ErrNotFound)`)
rather than passing through whatever the dependency returned — otherwise you leak an implementation detail
and break the contract callers rely on.

## Capitalized / punctuated error strings

```go
return errors.New("Failed to connect.")   // ← capital F, trailing period
```

Error strings are usually printed mid-sentence after context, so: lower-case, no trailing punctuation —
`errors.New("connect: connection refused")`. Proper nouns and acronyms keep their case.
