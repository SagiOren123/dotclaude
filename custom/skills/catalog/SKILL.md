---
name: catalog
description: Sync personal skill and rules catalog. Use when user wants to sync ~/.claude with the YAML catalog, install or remove skills/rules by flipping installed, or fix catalog drift. Triggers on "sync skills", "sync catalog", "catalog sync", "update catalog".
---

# Catalog Manager

Syncs `~/.claude/skills/` and `~/.claude/rules/` against the personal YAML catalog trackers.
The sync logic lives in a deterministic tool — **do not re-derive it by hand**.
Run the tool and relay its output.

## The tool

```
bun run ~/gitClones/dotclaude/custom/skills/catalog/tooling/catalog.ts
```

Always applies. No dry-run flag. No subcommands. Roots default to
`~/gitClones/dotclaude` and `~/.claude`; override with `DOTCLAUDE_ROOT` /
`CLAUDE_HOME` only for testing. Requires the dotclaude repo checked out with its
`repos/` clones present. Reads `config/skills/*.yaml` and `config/rules/*.yaml` —
YAML is the source of truth.

## What sync does

For **every** tracker row:

| `installed` | Action |
|---|---|
| `true` | Create or **overwrite** `~/.claude/<path>` from the row's `source` |
| `false` | If the target exists, **remove** it; if absent, skip |

Items on disk that are not listed in any tracker are left alone. To manage presence, edit YAML
`installed`, then run sync.

Output lines:

```
+ skills/foo          # installed/overwritten
- skills/bar          # removed
! skills/baz (source missing: …)                    # fix the row's source
! skills/../qux (unsafe path)                       # path escapes ~/.claude — fix the row
! skills/quux (unsafe source)                       # source escapes the repo — fix the row
! config/skills/x.yaml (unreadable: …)              # whole file skipped — fix the YAML
installed=N  removed=M  missing=K  unsafe=K  tracker-errors=K
```

A tracker file that cannot be read is reported and skipped; every other file still syncs. The
`unsafe=` and `tracker-errors=` counts appear only when non-zero.

Exit code is non-zero if any row was source-missing or unsafe, or any tracker was unreadable.

## How to change what is installed

1. Edit the relevant row in `config/skills/*.yaml` or `config/rules/*.yaml`.
2. Set `installed:` to `true` or `false`.
3. Run the sync command above.
4. Relay the tool output.

Do **not** invent install/remove/diff/refresh/audit/status subcommands — the tool only syncs.

## How resolution works

Every YAML row is one flat entry:

| Field | Meaning |
|---|---|
| `name` | Display label |
| `description` | Optional short human one-liner for browsing; ignored by sync |
| `installed` | Literal `true` → install/overwrite; else remove-if-present |
| `source` | Repo-relative copy-from — a directory or a file. Copied verbatim on install |
| `path` | Target under `~/.claude/`, and the row's identity |

Kind is inferred from the `path` prefix — `skills/…` vs `rules/…`:

| `path` example | Installs to |
|---|---|
| `skills/<name>` | `~/.claude/skills/<name>/` |
| `rules/ecc/<lang>` | `~/.claude/rules/ecc/<lang>/` (whole language ruleset) |
| `rules/ecc/<dir>/<file>` | `~/.claude/rules/ecc/<dir>/<file>` (`dir` is typically `common` or `web`) |
| `rules/<file>` | `~/.claude/rules/<file>` |

A row whose `source` does not exist is reported as source-missing — fix the row.

Two rows must not share a `path` — the second would silently overwrite the first, and which one
wins depends on file order. The test suite enforces this.

### Quoting

Always wrap `description:` in double quotes. Prose is full of `: ` and ` #`, and an unquoted YAML
scalar reads those as structure — a colon-space makes the parser see a nested mapping and reject
the file, while a ` #` silently truncates the value. If the text itself contains a double quote,
rephrase it rather than escaping.

## Safety Rules

- The `installed` field in the YAML trackers is the source of truth — re-read the tracker, don't hardcode exceptions.
- Sources are never deleted — only `~/.claude/` copies are modified.
- Sync always mutates; show the user the tool output after running it.
- Both `path` and `source` are checked for traversal; a row that escapes either root is refused.

## Tooling

Single-file tool: `tooling/catalog.ts`, tested by `catalog.test.ts`. From `tooling/`:
`bun install` once, then `bun test` and `bun run typecheck`
(strict tsc + `noUncheckedIndexedAccess`).
