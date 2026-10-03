# go-idioms Checklist

- [ ] **Interfaces are consumer-side and narrow** — defined in the package that uses them, holding only the methods actually called; no interface defined "for mocking" beside its implementation.
- [ ] **Functions accept interfaces, return concrete structs** — not the reverse. Any fat concrete dependency you call one or two methods on (`*http.Client`, `*sql.DB`) is taken as a one-method interface *if a caller needs to substitute it* — verify the parameter type is actually the interface, not just claimed to be.
- [ ] **`io.Copy(io.Discard, r)` to count or drain a stream you don't keep** — not `io.ReadAll`; and an `http.Response.Body` is drained *and* closed so the connection can be reused.
- [ ] **The zero value is useful, or a `New…` constructor is the only path to a valid value** — no struct that nil-panics unless someone remembered to call a setup func.
- [ ] **Receivers are consistent per type** (all pointer or all value where it matters), named with a 1–2 letter abbreviation — never `this`/`self`/`me`.
- [ ] **Every resource is released with `defer` on the line after acquisition** — and no `defer` inside a loop that should be a separate function (defers run at function exit).
- [ ] **The error path is de-indented** — `if err != nil { return }` early; the happy path sits at the left margin, no `else`.
- [ ] **Slice/map aliasing is intentional** — `slices.Clone`/`maps.Clone` where the caller must not observe mutations; sub-slices known to share backing storage.
- [ ] **No `i := i` loop-variable shadow on a 1.22+ module** — the capture bug is gone; the shadow is dead code.
- [ ] **Names follow the review guides** — MixedCaps, no stutter (`http.Server`), initialisms one case (`appID`, `ServeHTTP`), short locals, no `util`/`common`/`misc` packages.
- [ ] **Exported identifiers have doc comments that start with the name** (`// Server handles …`).
- [ ] **`gofmt -l .` empty and `go vet ./...` clean.**
