# Wrapping and inspecting errors

Source: go.dev/blog/go1.13-errors and the `errors`/`fmt` package docs, verified 2026-07.

## Wrap with `%w` to add context and preserve the cause

```go
if err != nil {
	return fmt.Errorf("store.Load %s: %w", id, err)
}
```

`%w` records `err` as the wrapped cause, reachable via `errors.Unwrap`, `errors.Is`, and `errors.As`. Add
context that says *where* and *what* — the operation and its key inputs — so the final message reads as a
trail: `store.Load 42: query users: connection refused`.

**One `%w` per `Errorf`** before 1.20; since **1.20** multiple `%w` verbs (joining several causes) are
supported and produce a multi-error like `errors.Join`.

## `%v` deliberately hides the cause

> "Wrapping an error makes that error part of your API. If you don't want to commit to supporting that
> error as part of your API in the future, you shouldn't wrap the error."

So the choice of `%w` vs `%v` is an API decision, not a formatting one:

```go
// expose: callers may branch on the underlying os error
return fmt.Errorf("read %s: %w", path, err)

// hide: the *os.PathError is an implementation detail; callers get text only
return fmt.Errorf("read %s: %v", path, err)
```

The human-readable message is identical either way — wrapping is purely about whether *programs*
downstream can inspect the cause.

## Inspect with `errors.Is` and `errors.As`

- **`errors.Is(err, target)`** — walks the `Unwrap` chain, returns true if any error in it equals
  `target` (or matches via a custom `Is` method). Use for **sentinels**:

```go
if errors.Is(err, ErrNotFound) { … }
if errors.Is(err, context.DeadlineExceeded) { … }
```

- **`errors.As(err, &target)`** — walks the chain, and if it finds an error assignable to `*target`,
  assigns it and returns true. Use for **typed errors** you need data from:

```go
var perr *fs.PathError
if errors.As(err, &perr) {
	log.Printf("failed on path %s", perr.Path)
}
```

Never compare `err.Error()` strings — the string changes when wrapped and does not survive refactoring.

## `errors.Unwrap` and `errors.Join`

- **`errors.Unwrap(err)`** returns the next error in the chain (what `%w` wrapped), or nil. You rarely
  call it directly — `Is`/`As` do the walking — but it is the mechanism.
- **`errors.Join(errs...)`** (1.20+) combines several errors into one whose `Is`/`As` inspect each. Useful
  for accumulating validation failures or joining a deferred `Close` error into a named return:

```go
defer func() { err = errors.Join(err, f.Close()) }()
```

## Custom `Is` and `As` methods

An error type can define its own matching:

```go
func (e *NotFoundError) Is(target error) bool {
	return target == ErrNotFound          // *NotFoundError matches the sentinel too
}
```

`errors.Is` consults an `Is` method when present; `errors.As` consults an `As` method. Use sparingly —
for making a typed error also match a sentinel, or matching on a field — not as a general escape hatch.
