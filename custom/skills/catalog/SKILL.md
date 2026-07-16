---
name: catalog
description: Sync personal skill and rules catalog. Use when user wants to sync ~/.claude with the YAML catalog, install or remove skills/rules by flipping status, or fix catalog drift. Triggers on "sync skills", "sync catalog", "catalog sync", "update catalog".
---

# Catalog Manager

Syncs `~/.claude/skills/` and `~/.claude/rules/` against the personal YAML catalog trackers.
The sync logic lives in a deterministic tool — **do not re-derive it by hand**.
Run the tool and relay its output.

## The tool

```
bun run ~/gitClones/dotclaude/custom/skills/catalog/tooling/catalog.ts
# or
bun run ~/gitClones/dotclaude/custom/skills/catalog/tooling/catalog.ts sync
```

Always applies. No dry-run flag. Roots are auto-detected (`DOTCLAUDE_ROOT` marker-walks to the
repo; `CLAUDE_HOME` defaults to `~/.claude`); override with env vars only for testing. Requires
the dotclaude repo checked out with its `repos/` clones present. Reads
`config/skills/*.yaml` and `config/rules/*.yaml` — YAML is the source of truth.

## What sync does

For **every** tracker row:

| `status` | Action |
|---|---|
| `installed` | Create or **overwrite** `~/.claude/<install>` from the row's `path` |
| `not-installed` | If the target exists, **remove** it; if absent, skip |

Items on disk that are not listed in any tracker are left alone. To manage presence, edit YAML
`status`, then run sync.

Output lines:

```
+ skills/foo          # installed/overwritten
- skills/bar          # removed
! skills/baz (source missing: …)
installed=N  removed=M  missing=K
```

Exit code is non-zero if any `source-missing` or unsafe-identity rows occurred.

## How to change what is installed

1. Edit the relevant row in `config/skills/*.yaml` or `config/rules/*.yaml`.
2. Set `status:` to `installed` or `not-installed`.
3. Run the sync command above.
4. Relay the tool output.

Do **not** invent install/remove/diff/refresh/audit/status subcommands — the tool only syncs.

## How resolution works

Every YAML row is one flat entry with two path fields:

| Field | Meaning |
|---|---|
| `path` | Source locator, repo-relative — a directory or a file. Copied verbatim on install. |
| `install` | Target under `~/.claude/`, and the row's identity. |

Kind is inferred from the `install` prefix — `skills/…` vs `rules/…`:

| `install` example | Installs to |
|---|---|
| `skills/<name>` | `~/.claude/skills/<name>/` |
| `rules/ecc/<lang>` | `~/.claude/rules/ecc/<lang>/` (whole language ruleset) |
| `rules/ecc/<dir>/<file>` | `~/.claude/rules/ecc/<dir>/<file>` (`dir` is typically `common` or `web`) |
| `rules/<file>` | `~/.claude/rules/<file>` |

A row whose `path` points at a source that does not exist is reported as source-missing — fix the row.

## Safety Rules

- The `status` field in the YAML trackers is the source of truth — re-read the tracker, don't hardcode exceptions.
- Sources are never deleted — only `~/.claude/` copies are modified.
- Sync always mutates; show the user the tool output after running it.

## Tooling

Single-file tool: `tooling/catalog.ts`, tested by `catalog.test.ts`. From `tooling/`:
`bun install` once, then `bun test` and `bun run typecheck`
(strict tsc + `noUncheckedIndexedAccess`).
