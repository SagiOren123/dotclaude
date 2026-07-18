# Handling strategy: errors as values, handle once

Source: Effective Go, Go Code Review Comments, and the error-handling blog posts, verified 2026-07.

## Errors are values, not exceptions

Go has no exceptions for ordinary failure. A function that can fail returns an `error` as its last
result, and the caller checks it. This is verbose on purpose — the failure path is visible in the code,
not hidden in a stack unwind.

```go
f, err := os.Open(path)
if err != nil {
	return fmt.Errorf("open %s: %w", path, err)
}
```

## `panic`/`recover` is not error handling

- **`panic`** is for a violated invariant — "this cannot happen unless the program is broken" — or truly
  unrecoverable state. Bad *input*, a missing *file*, a failed *request* are expected errors; return
  them.
- **`recover`** turns a panic back into a value, and belongs only at a **defined boundary**: a request
  handler that must not take down the server, a worker loop that must survive one bad job. It catches the
  panic, converts it to an error or a logged failure, and continues. It is never general flow control.

```go
func (s *Server) handle(w http.ResponseWriter, r *http.Request) {
	defer func() {
		if p := recover(); p != nil {
			log.Printf("panic in handler: %v", p)
			http.Error(w, "internal error", 500)
		}
	}()
	s.route(w, r)
}
```

## Handle each error exactly once

The single most common review flag after unchecked errors: **logging and returning the same error.**
Choose one:

- **Return it** (with context via `%w`) — this *is* handling it; you have passed the decision up.
- **Log it** — only where you actually decide what to do, which is the top boundary: the HTTP handler,
  the CLI `main`, the worker loop. That is where the error stops travelling.

Logging *and* returning means every layer re-reports the same failure, producing a pile of near-identical
log lines and burying the one that matters. Add context on the way up; format and log once at the top.

## Add context, do not restate

Good wrapping says what *this layer* was doing, so the assembled chain is a trail:

```
handler: create user alice: store.Insert: exec: connection refused
```

Bad wrapping restates the inner error (`fmt.Errorf("error: %w", err)` — adds nothing) or drops the
subject (`fmt.Errorf("failed: %w", err)` — failed at what?). Include the operation and the key inputs;
omit the word "error" and "failed," which the reader already knows.

## Where the boundaries are

| Boundary | What it does with an error |
|---|---|
| Deep helper | wrap with context, return |
| Mid-layer service | wrap with context, return; maybe branch with `errors.Is` |
| Top boundary (handler / `main` / worker) | log once, map to an exit code / HTTP status / retry decision |

The deeper code never logs; the top boundary never just re-wraps. Keep that discipline and the log has
one line per failure, with the full trail.
