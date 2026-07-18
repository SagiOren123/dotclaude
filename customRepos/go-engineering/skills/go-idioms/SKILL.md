---
name: go-idioms
description: Write Go that reads as Go — the idioms a Go reviewer expects. Use when asked to make code more idiomatic, decide where an interface belongs, design a struct's zero value, use defer for cleanup, handle the comma-ok and error-flow patterns, work with slices/maps without aliasing bugs, or name and lay out a package per the Go review guides.
---

# Go Idioms

Produces code a Go reviewer reads without friction: the interface is defined where it's used and holds
one method, the zero value is ready, cleanup is a `defer` on the line after acquisition, the error path
is de-indented, and the names follow the review guides so `gofmt` and `go vet` never have to argue.

The rules are in `~/gitClones/dotclaude/customRepos/go-engineering/CLAUDE.md`. The authority behind them
is in `~/gitClones/dotclaude/customRepos/go-engineering/skills/go-reference/`. This skill is how to apply
them.

## Start here

1. **Accept interfaces, return structs — and define the interface in the consumer.** A function takes the
   narrowest interface it uses (often one method), returns a concrete type, and the interface is declared
   in the package that *calls* it, not beside the implementation. `references/interfaces-and-types.md`.
2. **Make the zero value useful.** Design so `var x T` is ready to use (like `sync.Mutex`,
   `bytes.Buffer`) instead of nil-panicking without a constructor. When a constructor is unavoidable,
   `New…` is the only door to a valid value. `references/interfaces-and-types.md`.
3. **`defer` cleanup at the point of acquisition, and de-indent the error path.** Open then `defer
   close` on the next line; `if err != nil { return … }` early so the happy path stays at the left
   margin. `references/values-and-flow.md`.
4. **Slices and maps are references — copy when you must not alias.** `append` may or may not share
   backing storage; a sub-slice shares it; a map is never copied by assignment. `slices.Clone`/`maps.Clone`
   when the caller must not see mutations. `references/values-and-flow.md`.
5. **Short lower-case package names, no stutter, initialisms in one case.** `http.Server` not
   `http.HTTPServer`; `appID` not `appId`; no `util`/`common`/`misc`. Exported names get doc comments
   starting with the name. `references/naming-and-packages.md`.
6. **Check `anti-patterns.md`**, then run `checklist.md`.

## The decisions this skill exists to get right

| Question | Answer | Where |
|---|---|---|
| Where does this interface live? | In the consumer package, defined when first used | `references/interfaces-and-types.md` |
| Constructor or zero value? | Zero value if you can make it useful; `New…` only when you can't | `references/interfaces-and-types.md` |
| Pointer or value receiver? | Pointer if it mutates or the struct is large; be consistent per type | `references/interfaces-and-types.md` |
| How do I release this resource? | `defer` on the line after acquiring it | `references/values-and-flow.md` |
| Will this slice/map alias the caller's? | Yes unless you `Clone`; sub-slices share backing | `references/values-and-flow.md` |
| What do I name it? | Short, MixedCaps, no stutter; the review guides own the rules | `references/naming-and-packages.md` |

## References

| File | Covers |
|---|---|
| `references/interfaces-and-types.md` | Accept-interfaces/return-structs, consumer-side interfaces, zero value, constructors, pointer vs value receivers, embedding |
| `references/values-and-flow.md` | `defer`, de-indented error flow, comma-ok, slices/maps aliasing, `range` semantics (1.22/1.23), named returns |
| `references/naming-and-packages.md` | Package naming, no-stutter, initialisms, doc comments, `internal/`, file/package layout |

## Verify

`gofmt -l .` empty, `go vet ./...` clean, and the code reads as intent:

```go
// consumer-side interface, defer cleanup, de-indented error path — three idioms in a few lines:
type Store interface {
	Get(id string) ([]byte, error) // only the one method this function uses
}

func Load(s Store, f *os.File, id string) ([]byte, error) {
	defer f.Close()          // released on every return path
	data, err := s.Get(id)
	if err != nil {          // error path de-indented; happy path at the margin
		return nil, fmt.Errorf("load %s: %w", id, err)
	}
	return data, nil
}
```

Run `go vet ./...` and `golangci-lint run`. A fat interface, a nil-panicking zero value, a leaked
resource, or a non-idiomatic name shows up here or in review — that is the test.
