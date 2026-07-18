# defer, control flow, slices, and maps

Source: Effective Go, the spec (go.dev/ref/spec), and the 1.22/1.23 release notes, verified 2026-07.

## `defer` at the point of acquisition

Acquire a resource, then `defer` its release on the very next line, so no return path can forget it:

```go
f, err := os.Open(path)
if err != nil {
	return err
}
defer f.Close()   // fires on every return below
```

Two rules that catch people:

- **`defer` runs at function exit, not block exit.** A `defer` in a loop accumulates until the function
  returns (a descriptor leak). Extract the loop body into its own function so each `defer` fires per
  iteration.
- **Deferred arguments are evaluated immediately; the call runs later.** `defer fmt.Println(i)` captures
  `i`'s value now. A closure `defer func(){ … i … }()` sees the final value.
- **Checking a deferred `Close` error** matters for writers (a failed flush loses data):
  `defer func() { err = errors.Join(err, f.Close()) }()` with a named return.

## De-indent the error path

Handle the failure and return; keep the happy path at the left margin. No `else` after a `return`.

```go
// idiomatic
if err != nil {
	return nil, err
}
// … happy path continues here, un-indented
```

## The comma-ok idiom

Map lookups, type assertions, and channel receives all have a two-value form that distinguishes
"absent/failed" from "present but zero":

```go
v, ok := m[key]         // ok is false when key is absent (v is the zero value)
s, ok := x.(string)     // ok is false when x is not a string (no panic)
v, ok := <-ch           // ok is false when ch is closed and drained
```

Use it whenever the zero value is a legitimate stored value — otherwise you cannot tell "missing" from
"present and zero."

## `range` semantics (know your version)

- **Loop variables are per-iteration since Go 1.22.** `for i := range xs { go func() { use(i) }() }`
  closes over a fresh `i` each pass. The old `i := i` shadow is dead code on 1.22+.
- **`for range n`** (1.22) iterates an integer: `for i := range 10 { … }`.
- **Range-over-func** (1.23): a function of type `func(func(K, V) bool)` is a valid range expression —
  this is how custom iterators (`slices.All`, `maps.Keys`, your own via `iter.Seq`) are consumed.
- Ranging a slice copies the *element* into the loop variable; to mutate in place, index: `xs[i].field = …`.

## Slices are references with a length and a capacity

A slice is a header (pointer, len, cap) over a backing array. Consequences:

- **Passing a slice passes the header** — the callee sees the same backing array; mutating an element is
  visible to the caller. But `append` inside the callee may reallocate, so appended elements may not be.
- **A sub-slice shares backing storage.** `xs[1:3]` points into `xs`; writing `ys[0]` writes `xs[1]`.
- **`append` may or may not reallocate** depending on capacity — never rely on it aliasing or not.
- When the caller must not observe your mutations, **`slices.Clone(xs)`**; to force `append` to
  reallocate, use the three-index slice `xs[a:b:b]` (cap == len).
- Idiom: declare an empty slice as `var t []T` (nil, appends fine), not `t := []T{}`.

## Maps

- **A map is a reference; assigning it does not copy.** Two variables holding the same map see each
  other's writes. `maps.Clone` for an independent copy.
- **Reading a nil map is fine (zero value); writing one panics.** Initialize with `make(map[K]V)` or a
  literal before writing.
- **Iteration order is randomized** by design — never depend on it; sort the keys if you need order.
- Concurrent map access (read + write from different goroutines) is a data race and will panic or
  corrupt — guard with a mutex or use `sync.Map` for the specific append-heavy/disjoint-key cases it fits.
