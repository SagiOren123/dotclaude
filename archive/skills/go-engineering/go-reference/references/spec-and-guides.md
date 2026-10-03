# The spec, Effective Go, and the review guides

The four documents a Go claim traces to, and which one owns which question. Verified against go.dev
(2026-08).

## The Go Programming Language Specification — go.dev/ref/spec

Authoritative for *language behavior*. It is deliberately small; read it rather than guess. Cite it for:

- **Assignability and conversions** — when a value of one type may be assigned to or converted to another.
- **Method sets** — a value of type `T` has the methods with receiver `T`; a value of `*T` has the
  methods with receiver `T` *and* `*T`. This is why a pointer-receiver method is not in the interface
  satisfied by a non-addressable value.
- **`for range` semantics** — including the 1.22 and 1.23 changes (go.dev/ref/spec#For_range).
- **Zero values** — every type has one; the spec lists them (`0`, `""`, `nil`, `false`, and the
  element-wise zero for composites).

## Effective Go — go.dev/doc/effective_go

Authoritative for *idiom* — how Go is written, not merely what compiles. Source of:

- **"Accept interfaces, return structs"** and defining interfaces where they are used.
- **The zero-value-is-useful philosophy** — design so `var b bytes.Buffer` is ready without a constructor.
- **`defer` for cleanup**, named results, and the comma-ok idiom.

Caveat: Effective Go predates generics (1.18) and modules. For anything post-2012, pair it with the
release notes (go.dev/doc/go1.NN) and the *What's New* pages. It has not been rewritten for generics.

## Go Code Review Comments — go.dev/wiki/CodeReviewComments

Authoritative for *the review bar* — the specific things a Go reviewer flags. The load-bearing ones,
quoted:

- **Error strings**: "Error strings should not be capitalized (unless beginning with proper nouns or
  acronyms) or end with punctuation, since they are usually printed following other context." So
  `fmt.Errorf("something bad")`, not `"Something bad."`.
- **Handle errors**: "Do not discard errors using `_` variables. If a function returns an error, check
  it... Handle the error, return it, or, in truly exceptional situations, panic."
- **Interfaces**: "Go interfaces generally belong in the package that uses values of the interface type,
  not the package that implements those values." And: "Do not define interfaces before they are used" /
  do not define them "for mocking."
- **Context**: "Most functions that use a Context should accept it as their first parameter." And "Don't
  add a Context member to a struct type."
- **Receiver names**: a one- or two-letter abbreviation of the type, consistent across every method —
  never `me`, `this`, or `self`.
- **Initialisms** keep a consistent case: `appID`, `ServeHTTP`, `XMLHTTPRequest` — not `appId`,
  `ServeHttp`.
- **Empty slices**: "prefer `var t []string` over `t := []string{}`" — the nil slice is the idiom.

## The Google Go Style Guide — google.github.io/styleguide/go

Authoritative for *the expanded rationale* behind the review comments — the same rules with worked
examples and the "why." Its three tiers (Style Guide / Style Decisions / Best Practices) are useful when
a reviewer and an author disagree on a judgment call; cite the relevant decision.

## Version facts — what landed where

These do not change. Once a feature has landed in a release, that release is a permanent fact.

| Feature | Landed | Note |
|---|---|---|
| Loop variables per-iteration | **1.22** | "each iteration of the loop creates new variables" — the old capture bug is gone; drop `i := i` shadows |
| `for range n` over an integer | **1.22** | `for i := range 10 { … }` |
| Range-over-func iterators + `iter` package | **1.23** | `func(func() bool)`, `func(func(K) bool)`, `func(func(K,V) bool)`; `slices`/`maps` iterator funcs |
| `tool` directive in `go.mod`, `go tool`, `go get -tool` | **1.24** | replaces the `tools.go` blank-import hack |
| Generic type aliases | **1.24** | a type alias may be parameterized |
| `testing.B.Loop()` benchmark loop | **1.24** | replaces `for i := 0; i < b.N; i++` — prevents the compiler from optimizing away the body |
| `sync.WaitGroup.Go` | **1.25** | `Add`/`defer Done` in one call |
| `runtime/pprof` goroutineleak profile (experiment) | **1.26** | detects permanently blocked goroutines; GA in 1.27 |
| Generic methods on types | **1.27** | a method may declare its own type parameters; interface methods cannot |
| Struct literal keys as field selectors | **1.27** | any valid field selector, not only top-level field names |
| Generalized function type inference | **1.27** | applies wherever a generic function is assigned/converted to a matching function type |
| `encoding/json/v2`, `encoding/json/jsontext` | **1.27** | v2 API + low-level streaming; v1 is backed by v2 for faster unmarshal |
| `uuid` package | **1.27** | native UUID generate/parse |
| `crypto/mldsa` (ML-DSA, FIPS 204) | **1.27** | post-quantum signatures; integrated with `crypto/x509` and `crypto/tls` |
| `go mod tidy` require-block consolidation | **1.27** | modules with `go 1.27+` get at most two `require` blocks (direct + indirect) |
| `go test` `stdversion` vet check (default) | **1.27** | flags stdlib symbols too new for the module's `go` directive |

Verified against go.dev/doc/go1.NN, 2026-08. Do not state a "landed in version X" claim without checking
it against that page — the release notes are the source, and the version pages are stable URLs.

## The current release — perishable, check it rather than cite it

Everything above is permanent; **this is not.** A "latest stable" written into a file goes stale on the
next release with nothing to signal it, so treat the number below as a snapshot and prefer the local
answer:

```bash
go version                       # what this machine actually runs
```

As of **2026-08**: latest stable **1.27** (1.27.0 released 2026-08-19), with generic methods, size-specialized
small-allocation (~1% throughput gain on allocation-heavy workloads), and the goroutineleak profile GA in
`runtime/pprof` (go.dev/doc/go1.27). Current releases and dates: go.dev/doc/devel/release.
