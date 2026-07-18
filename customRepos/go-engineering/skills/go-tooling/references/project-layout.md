# Project layout

Source: Effective Go, go.dev/doc/modules/layout, and the community "standard layout" discussion, verified
2026-07. The guiding rule: **structure follows size.** Do not adopt a big layout for a small program.

## Small: flat

A single binary of a few hundred lines does not need directories:

```
app/
  go.mod
  main.go
  server.go
  server_test.go
  store.go
```

Everything is `package main` (or a couple of packages). Add structure when you feel the pain of not
having it — not before.

## Medium: separate the library from the binary

When there is reusable logic, split it into packages and keep `main` thin:

```
app/
  go.mod
  main.go            # package main — wiring only: flags, config, call into the packages
  store/
    store.go
    store_test.go
  http/
    handler.go
```

`main` parses flags, builds dependencies, and calls into the packages; the logic is testable without
running the binary.

## Large: `cmd/` and `internal/`

Reach for the fuller layout only when the size earns it:

```
app/
  go.mod
  cmd/
    server/main.go   # one directory per binary
    migrate/main.go
  internal/          # importable only within this module — the enforced private boundary
    store/
    auth/
  api/               # public: importable by other modules (only if you have external importers)
```

- **`cmd/<name>/`** — one per executable, each a tiny `package main`. Use it when there is more than one
  binary, or to keep the root uncluttered.
- **`internal/`** — the compiler forbids imports of `internal/...` from outside the module subtree rooted
  at `internal/`'s parent. This is the real public/private boundary; put everything not meant for external
  import here.
- **`pkg/`** — a convention for "public library code," but contested and often unnecessary. Do not create
  it reflexively; a flat package at the root is public by default. Skip `pkg/` unless a large repo already
  uses it as a convention.

## Package boundaries

- **A package is a cohesive unit** with a clear responsibility, not a bucket of files by kind. Avoid
  splitting a tiny package into `models.go`/`handlers.go`/`service.go` for layering's sake; do split a
  large file by the type family it holds.
- **No `util`/`common`/`helpers`/`misc`** packages — name for what the code provides.
- **Package-level docs** go in a `// Package name …` comment; for a large package put it in a `doc.go`.
- **Avoid import cycles** — they are a compile error. An external test package (`foo_test` in the same
  directory) breaks a test-only cycle and forces testing through the public API.

## The `main` package stays thin

`main` is glue: parse flags/env, build the object graph, start, handle signals, exit with a code. All
logic lives in importable packages so it can be tested without executing the binary. A fat `main` with
business logic is untestable and un-reusable.
