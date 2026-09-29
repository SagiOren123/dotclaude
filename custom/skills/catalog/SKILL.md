---
name: catalog
description: Sync ~/.claude and ~/.cursor from the YAML catalog. Use for sync skills, sync catalog, catalog sync, update catalog, flipping installed, or fixing drift.
---

# Catalog Manager

Applies the personal YAML trackers to Claude and Cursor in one command.
The sync logic lives in a deterministic tool — **do not re-derive it by hand**.
Run the tool and relay its output.

## The tool

```
bun run ~/gitClones/dotclaude/custom/skills/catalog/tooling/catalog.ts
```

Works from any cwd: the script resolves the checkout it lives in. `DOTCLAUDE_ROOT`
overrides that (testing only). Missing `config/skills` and `config/rules` at the
resolved root is a tracker-error (exit 1). Homes default to `~/.claude` and
`~/.cursor`; override with `CLAUDE_HOME` / `CURSOR_HOME`. Requires `repos/`
clones present when rows source from `repos/`. YAML is the source of truth.

Always applies. No dry-run flag. No subcommands.

## What one run does

**Copy rows** in `config/skills/*.yaml`, `config/rules/*.yaml` (default home
`claude`) and `config/cursor/*.yaml` except `plugins.yaml` (default home
`cursor`). A row's `homes:` list overrides the default, so one row can land in
both homes — never file the same item in two trackers.

| `installed` | Action |
|---|---|
| `true` | Create or **overwrite** `<home>/<path>` from the row's `source` |
| `false` | If the target exists, **remove** it; if absent, skip |

Before any copy, every row is linted (source exists, path accepted by its home,
no duplicate path in one home). A failing row is reported and then neither
installed nor removed. Unreadable trackers are skipped; every other file still
syncs.

**Claude plugins** (`config/claude/plugins.yaml`): merge `installed` into
`CLAUDE_HOME/settings.json` `enabledPlugins`. Names not in the tracker are left
alone. Missing `settings.json` is a tracker-error — the tool does not create it.

**Cursor plugins** (`config/cursor/plugins.yaml`): report only — cache audit under
`CURSOR_HOME/plugins/cache/cursor-public/<name>/`. Never writes plugin state;
toggle in the Cursor UI.

Items on disk that are not listed in any copy tracker are left alone. To manage
presence, edit YAML `installed`, then run sync.

Output lines:

```
+ skills/foo          # installed/overwritten in ~/.claude
+ cursor:agents/foo.md # same, in ~/.cursor (non-Claude homes are prefixed)
- skills/bar          # removed
! skills/baz (source missing: …)                    # fix or delete the row
! skills/../qux (unsafe path)                       # path escapes the home
! skills/quux (unsafe source)                       # source escapes the repo
! skills/dup (claimed by a, b)                      # two rows, one path, one home
! cursor:skills/x (path not accepted by this home)  # cursor: agents/ or hooks.json
! config/skills/x.yaml (unreadable: …)              # whole file skipped
installed=N  removed=M  missing=K  unsafe=K  lint=K  tracker-errors=K
enabledPlugins: updated N rows (M true)
cursor plugins (report only — toggle in Cursor UI):
plugin slack: ok (cached)
! plugin figma: wanted — enable in Cursor UI
```

`unsafe=`, `lint=`, and `tracker-errors=` appear only when non-zero. Exit code is
non-zero on source-missing, unsafe, lint failure, unreadable tracker, or a root
with neither `config/skills` nor `config/rules`.

## How to change what is installed

1. Edit the relevant row in `config/skills/*.yaml`, `config/rules/*.yaml`,
   `config/cursor/*.yaml`, or `config/claude/plugins.yaml`.
2. Set `installed:` to `true` or `false`.
3. Run the sync command above.
4. Relay the tool output.

Do **not** invent install/remove/diff/refresh/audit/status subcommands — the tool only syncs.

## Skill index vs activation

`installed: true` puts the skill in the agent's retrieve set (name + description).
It does **not** mean the full body should load every turn — progressive disclosure
still applies, and a retrieved skill may still be the wrong activation for this state.
Prefer `installed: false` for skills that should never enter the index.

## How resolution works

Every copy-tracker row is one flat entry:

| Field | Meaning |
|---|---|
| `name` | Display label |
| `description` | Optional short human one-liner for browsing; ignored by sync |
| `installed` | Literal `true` → install/overwrite; else remove-if-present |
| `source` | Repo-relative copy-from — a directory or a file. Copied verbatim on install |
| `path` | Target under each home, and the row's identity within a home |
| `homes` | Optional list of `claude` / `cursor`. Default: the tracker directory's home |

`path` is joined onto the home as-is. Typical values:

| `path` | Lands at |
|---|---|
| `skills/<name>/SKILL.md` or `skills/<name>` | under `~/.claude/skills/` |
| `rules/…` | under `~/.claude/rules/` |
| `agents/<name>.md` | `~/.claude/agents/` and/or `~/.cursor/agents/` per the row's `homes` |
| `hooks.json` | `~/.cursor/hooks.json` |

Plugin trackers use a `plugins:` list (`name`, `installed`) instead of `source`/`path`.

### Quoting

Always wrap `description:` in double quotes. Prose is full of `: ` and ` #`, and an unquoted YAML
scalar reads those as structure — a colon-space makes the parser see a nested mapping and reject
the file, while a ` #` silently truncates the value. If the text itself contains a double quote,
rephrase it rather than escaping.

## Safety Rules

- The `installed` field in the YAML trackers is the source of truth — re-read the tracker, don't hardcode exceptions.
- Sources are never deleted — only copies under `CLAUDE_HOME` / `CURSOR_HOME` (and the `enabledPlugins` slice) are modified.
- Sync always mutates; show the user the tool output after running it.
- Both `path` and `source` are checked for traversal; a row that escapes either root is refused.

## Tooling

`tooling/catalog.ts`, `plugins-yaml.ts`, and `yaml.ts`, tested by `catalog.test.ts`
and `plugins-yaml.test.ts`. From `tooling/`: `bun install` once, then `bun test`
and `bun run typecheck` (strict tsc + `noUncheckedIndexedAccess`).
