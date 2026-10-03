# Naming and package layout

Source: Effective Go and Go Code Review Comments (go.dev/wiki/CodeReviewComments), verified 2026-07.

## Package names

- **Short, lower-case, single word, no underscores or MixedCaps.** `http`, `json`, `token`, `retry`.
- **The package name qualifies its contents — do not repeat it.** `bufio.Reader`, not `bufio.BufReader`;
  `user.Service`, not `user.UserService`. This "no stutter" rule is the most common naming flag.
- **No `util`, `common`, `helpers`, `misc`, `base`, `shared`.** These name a junk drawer, not a concept.
  Split by what the code *provides*: a retry helper is package `retry`, not `util.Retry`.
- The name is chosen by the *importer's* experience: `chubby.File`, read at the call site, should read
  naturally.

## Identifier names

- **MixedCaps / mixedCaps, never underscores.** Exported `MaxLength`, unexported `maxLength` — never
  `MAX_LENGTH` or `max_length`. This holds even where other languages would use SCREAMING_CASE for
  constants.
- **Initialisms keep a single consistent case.** `URL`, `ID`, `HTTP`, `API` are all-caps when exported
  and all-lower when not, as a unit: `ServeHTTP`, `userID`, `parseURL`, `xmlHTTPRequest` — never
  `ServeHttp`, `userId`, `parseUrl`.
- **Short locals, longer exports.** "Prefer `c` to `lineCount`, `i` to `sliceIndex`" for tight scopes;
  an exported API gets a descriptive name. Scope drives length — a variable used two lines down can be
  one letter.
- **Getters drop the `Get`.** A method returning the `owner` field is `Owner()`, not `GetOwner()`.
  Setters keep `Set`: `SetOwner(o)`.

## Doc comments

- **Every exported identifier gets a doc comment, and it starts with the identifier's name:**

```go
// Server serves HTTP requests for the token service.
type Server struct{ … }

// Parse reads r and returns the decoded Report, or an error if r is malformed.
func Parse(r io.Reader) (*Report, error) { … }
```

This is what `go doc` and pkg.go.dev render, and starting with the name makes the rendered sentence
grammatical. Package-level doc goes in a `// Package name …` comment on the `package` line of one file
(conventionally `doc.go` for large packages).

## File and package layout

- **Group by responsibility, not by kind.** A package is a cohesive unit; do not split `models.go`,
  `handlers.go`, `utils.go` by layer inside one tiny package for its own sake — but do split a large
  file by the family of types it holds (`server.go`, `client.go`, `errors.go`).
- **`internal/`** makes a package importable only within the module subtree rooted at `internal/`'s
  parent — the compiler-enforced private boundary. Use it for code that is not part of your public API.
- **`cmd/<binary>/main.go`** for each executable when there is more than one, or when you want the module
  root uncluttered. A single small program can just be `main.go` at the root — reach for `cmd/` and
  `internal/` when the size earns them, not by reflex.
- **Test files** are `foo_test.go` beside `foo.go`; an external test package `foo_test` (same directory,
  different package clause) tests only the public API and breaks import cycles.
