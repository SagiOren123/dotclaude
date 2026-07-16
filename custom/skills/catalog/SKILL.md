---
name: catalog
description: Manage personal skill and rules catalog. Use when user wants to sync ~/.claude with the catalog, install missing skills, remove unused skills, update skill status, compare installed vs catalog, or audit what's active. Triggers on "sync skills", "install skill", "what's missing", "update catalog", "catalog diff".
---

# Catalog Manager

Syncs `~/.claude/skills/` and `~/.claude/rules/` against the personal YAML catalog trackers.
The load / plan / apply / status logic lives in a deterministic tool — **do not re-derive it by hand**.
Run the tool and relay its output.

## The tool

```
bun run ~/gitClones/dotclaude/custom/skills/catalog/tooling/catalog.ts <command> [--apply] [--json]
```

Roots are auto-detected (`DOTCLAUDE_ROOT` marker-walks to the repo; `CLAUDE_HOME` defaults to
`~/.claude`); override with env vars only for testing. Requires the dotclaude repo checked out
with its `repos/` clones present. The tool reads `config/skills/*.yaml` and `config/rules/*.yaml`
— YAML is the source of truth.

| Command | What it does |
|---|---|
| `catalog diff` | Print planned skills+rules changes (install / remove / keep / source-missing). Writes nothing. |
| `catalog sync [--apply]` | Remove-unlisted + install-all. Prints the plan; mutates only with `--apply`. |
| `catalog install <name> [--apply]` | Install one tracked item; flips its `status` to `installed`. |
| `catalog remove <name> [--apply]` | Remove one item; flips its `status` to `not-installed`. |
| `catalog audit` | Counts by status (computed, never hardcoded) + rows whose source is missing. |
| `catalog status <name> <installed\|not-installed>` | Flip `status` in the YAML tracker(s). |
| `--json` | Emit the structured action list instead of human tables. |

## Protocol (mutations)

1. Run the command **without `--apply`** first and show the user the plan.
2. On confirmation, re-run **with `--apply`**.
3. Relay the applied summary.

`--apply` is the confirm gate — never run `sync --apply` or `remove --apply` before the user has
seen and approved the plan.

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

A row whose `path` points at a source that does not exist is reported as `source-missing` — fix the row.

## Scope: skills and rules

The tool manages **both** skills and rules. `ecc/common` identities are never auto-removed.

## Safety Rules

- **Never** remove `~/.claude/rules/ecc/common/` — universal rules, always keep.
- The `status` field in the YAML trackers is the source of truth — re-read the tracker, don't hardcode exceptions.
- Always confirm the plan before any `--apply`.
- Sources are never deleted — only `~/.claude/` copies are modified.

## Tooling

Single-file tool: `tooling/catalog.ts` (types, load, plan, apply, render, CLI), tested by
`catalog.test.ts`. From `tooling/`: `bun install` once, then `bun test` and `bun run typecheck`
(strict tsc + `noUncheckedIndexedAccess`).
