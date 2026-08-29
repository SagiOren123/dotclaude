# Interfaces, receivers, and the zero value

Source: Effective Go and Go Code Review Comments (go.dev/wiki/CodeReviewComments), verified 2026-08.

## Accept interfaces, return structs

A function should take the narrowest interface it actually uses and return a concrete type. The caller
then knows exactly what it got back, and the function does not over-constrain what it accepts.

```go
// Accepts any reader; returns a concrete *Report the caller can use fully.
func Parse(r io.Reader) (*Report, error) { … }
```

Returning an interface hides the concrete type's other methods and forces callers through a lowest common
denominator — do it only when you genuinely have multiple implementations to hand back (e.g. a factory).

**The canonical case: an HTTP client.** A function that makes requests should take the one method it
uses, not the concrete `*http.Client`:

```go
// A one-method interface the consumer declares — *http.Client satisfies it,
// and so does a test double, without net/http in the test.
type Doer interface {
	Do(*http.Request) (*http.Response, error)
}

func Fetch(ctx context.Context, c Doer, url string) (*Result, error) { … }
```

Now the caller passes a real `*http.Client` in production and a stub in tests, with no `httptest` server
needed. This is the most-cited "accept interfaces" example in Go — reach for it whenever you take an
`*http.Client`, a `*sql.DB`, or any fat concrete dependency you only call one or two methods on.

**But mind YAGNI.** The interface earns its place when it buys a real seam — testability, or a second
implementation you actually have. Do *not* wrap every parameter in a bespoke interface speculatively; a
concrete type you construct and fully own (a `*Config`, a value type) stays concrete. The test is: "does
a caller need to substitute this?" If yes, accept the interface; if no, take the struct.

## Define interfaces in the consumer, and only when used

> "Go interfaces generally belong in the package that uses values of the interface type, not the package
> that implements those values." — Code Review Comments

The implementer just has methods; any type with the right method set satisfies an interface *implicitly*,
with no `implements` keyword. So the consumer declares the one-method interface it needs:

```go
// package report — the consumer owns the abstraction it depends on
type getter interface {
	Get(id string) ([]byte, error)
}

func Build(g getter, id string) (*Report, error) { … }
```

Corollary: **do not define an interface before you have a caller**, and **do not define one on the
implementer side "for mocking."** Without a real usage you cannot know the right method set, and a
mocking interface mirrors the whole struct. Test against the real implementation's public API instead.

The single-method-interface convention: name it `-er` — `Reader`, `Writer`, `Stringer`, `getter`.

## The zero value should be useful

Every type has a zero value (`0`, `""`, `nil`, `false`, field-wise for structs). Design so the zero value
is a valid ready state, following the stdlib:

```go
var mu sync.Mutex     // ready to Lock
var b bytes.Buffer    // ready to Write
var wg sync.WaitGroup // ready to Add
```

When you cannot make the zero value work (it must dial a connection, open a file, allocate a map that is
written), make a `New…` constructor the *only* path to a valid value and document that the zero value is
not usable. Avoid the middle ground where the zero value half-works.

## Pointer vs value receivers

- **Pointer receiver** (`func (s *S)`) if the method mutates the receiver, or the struct is large enough
  that copying is wasteful, or any method already needs a pointer.
- **Value receiver** (`func (s S)`) for small immutable values (a `Point`, a `time.Duration`-like type).
- **Be consistent per type** — do not mix. If any method needs a pointer receiver, give them all pointer
  receivers, so the method set is uniform and the type satisfies interfaces predictably.

Remember the method-set rule: a value of `*T` has both `T` and `*T` methods; a value of `T` has only `T`
methods. A pointer-receiver method is *not* in the interface a plain `T` value satisfies.

## Embedding, not inheritance

Go has no inheritance; it has **embedding** — an embedded type's exported methods and fields are promoted:

```go
type Server struct {
	*log.Logger        // Server now has Printf, etc., promoted from the embedded Logger
	addr string
}
```

Use it to compose behavior, not to model an "is-a" hierarchy. Prefer a named field over embedding when
you do not want the embedded API promoted to your type's surface — embedding is part of your public
contract.

## Generic methods (1.27+)

A method may declare its own type parameters — generic operations can live on the type they operate on
rather than as package-level generic functions:

```go
func (r *Rand) N[Int intType](n Int) Int { … }   // method on *Rand, like math/rand/v2
```

**Interface methods cannot be generic**, and a generic method cannot implement an interface method. Reach
for package-level generic functions when the operation is not tied to one receiver type; use generic
methods when the natural home is the type's namespace (as `math/rand/v2` does for `(*Rand).N`).
