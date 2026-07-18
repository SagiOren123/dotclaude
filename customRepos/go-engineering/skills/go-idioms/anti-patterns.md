# go-idioms Anti-Patterns

Each reads as reasonable and passes a casual review. Each is a bug, a hidden failure, or code fighting the
language.

## Interface defined beside its implementation "for mocking"

```go
// package store
type Store interface {              // ← every method the concrete type has, exported for tests
	Get(id string) ([]byte, error)
	Put(id string, b []byte) error
	Delete(id string) error
	List() ([]string, error)
}
type PostgresStore struct{ /* … */ }
```

The interface belongs in the *consumer*, holding only the methods that consumer calls. A function that
only reads takes `interface{ Get(string) ([]byte, error) }`. Producer-side "for mocking" interfaces grow
to mirror the whole struct and couple every caller to methods they never use. Return the concrete
`*PostgresStore`; let each caller declare the narrow interface it needs.

## Zero value that nil-panics

```go
type Cache struct {
	m map[string]string          // ← nil until someone calls NewCache
}
func (c *Cache) Get(k string) string { return c.m[k] }   // reads fine…
func (c *Cache) Set(k, v string)     { c.m[k] = v }      // ← panics on a zero Cache
```

`var c Cache; c.Set(...)` panics because writing a nil map is illegal. Either make the zero value useful
(lazy-init, or a type whose zero value works) or make `NewCache` the only way to get one and document
that. A half-initialized zero value that reads but not writes is the worst of both.

## Returning a typed nil as an error

```go
func find() *MyError { return nil }
func do() error {
	return find()               // ← error interface is now non-nil, wrapping a nil *MyError
}
if err := do(); err != nil {    // ← always true
	log.Fatal(err)              // prints "<nil>"
}
```

The interface carries the `*MyError` type, so it is not `nil` even though the pointer is. Return a literal
`nil` error, or type the variable as `error` from the start.

## `defer` inside a loop

```go
for _, path := range paths {
	f, err := os.Open(path)
	if err != nil { return err }
	defer f.Close()             // ← every file stays open until the function returns
	process(f)
}
```

`defer` runs at *function* exit, not loop-iteration exit — this leaks a descriptor per iteration. Pull the
body into its own function so each `defer` fires per file, or `f.Close()` explicitly at the end of the
iteration.

## Error path nested instead of de-indented

```go
func load(id string) (*Item, error) {
	item, err := fetch(id)
	if err == nil {             // ← happy path indented under the check
		if item.Valid() {
			return item, nil
		}
		return nil, errInvalid
	}
	return nil, err
}
```

Invert it: `if err != nil { return nil, err }`, then continue at the left margin. Go style keeps the
happy path un-indented and returns early on failure — no `else`.

## Sub-slice mutation leaking into the caller

```go
func firstN(xs []int, n int) []int {
	return xs[:n]               // ← shares xs's backing array
}
out := firstN(data, 3)
out = append(out, 99)          // may overwrite data[3], or not, depending on cap — a heisenbug
```

`xs[:n]` shares storage with `xs`; a later `append` may clobber the original or may reallocate,
unpredictably. Return `slices.Clone(xs[:n])` when the caller must not alias, or use the full three-index
slice `xs[:n:n]` to force reallocation on append.

## `io.ReadAll` to count or drain a body you don't keep

```go
body, err := io.ReadAll(resp.Body)   // ← allocates the entire body just to measure it
if err != nil { … }
length := len(body)                   // …and body is never used again
```

`io.ReadAll` pulls the whole stream into memory. When you only need the length, or only need to drain
the body so the connection can be reused, `io.Copy(io.Discard, resp.Body)` returns the byte count and
allocates nothing. And a response body that is never fully read (or never closed) pins its keep-alive
connection — `defer resp.Body.Close()` is not enough on its own; the body must also be drained. Keep
`ReadAll` for when you actually want the bytes.

## Accepting `*http.Client` where a one-method interface would do

```go
func Fetch(c *http.Client, url string) (*Result, error) { … }   // ← concrete, untestable without a live server
```

You call one method on it (`Do`). Take `interface{ Do(*http.Request) (*http.Response, error) }` instead,
and the caller can pass a `*http.Client` in production and a stub in tests — no `httptest` server. This is
the textbook "accept interfaces" case; taking the fat concrete type couples every caller and every test
to `net/http`. (Do apply YAGNI — the interface is worth it precisely because there *is* a seam to test;
see [`references/interfaces-and-types.md`](references/interfaces-and-types.md).)

## Stutter and `util` packages

```go
package user
type UserService struct{}       // ← user.UserService reads "user user service"
func UserNew() *UserService      // ← and user.UserNew
```

The package name is already a qualifier: `user.Service`, `user.New`. And a package named `util`,
`common`, `helpers`, or `misc` is a sign the code has no home — name packages for what they provide
(`retry`, `token`), not for being a junk drawer.
