---
name: catalog
description: Manage personal skill and rules catalog. Use when user wants to sync ~/.claude with top picks, install missing skills, remove unused skills, update skill status, compare installed vs catalog, or audit what's active. Triggers on "sync skills", "install skill", "what's missing", "update catalog", "catalog diff".
---

# Catalog Manager

Syncs `~/.claude/skills/` and `~/.claude/rules/` against the personal top-picks tracker.

## Catalog Paths

| Resource | Path |
|---|---|
| Config root | `~/gitClones/dotclaude/config/` |
| Skills top picks | `~/gitClones/dotclaude/config/skills/*.md` (one tracker file per category) |
| Rules top picks | `~/gitClones/dotclaude/config/rules/*.md` (one tracker file per category) |
| Installed skills | `~/.claude/skills/` |
| Installed rules | `~/.claude/rules/` |

There is no separate full-catalog layer anymore — `config/skills/` and `config/rules/` hold only the curated tracker files (plus `INDEX.md`). If you need to browse everything upstream, see the "Workspace Source Projects" table in each `INDEX.md`.

## Source Paths

| Source | Path pattern |
|---|---|
| ECC skills | `~/gitClones/dotclaude/repos/everything-claude-code/skills/<name>/` |
| Matt Pocock skills | `~/gitClones/dotclaude/repos/skills/skills/<category>/<name>/` |
| CLI-Anything skills | `~/gitClones/dotclaude/repos/CLI-Anything/skills/<name>/` |
| PM skills | `~/gitClones/dotclaude/repos/pm-skills/<name>/` |
| cli-engineering skills | `~/gitClones/dotclaude/customRepos/cli-engineering/skills/<name>/` |
| ECC rules (lang) | `~/gitClones/dotclaude/repos/everything-claude-code/rules/<lang>/` |
| OMC template rules | `~/gitClones/dotclaude/repos/oh-my-claudecode/templates/rules/<name>.md` |

`customRepos/` holds locally authored, self-contained *packages* (multi-skill, with their own rules and tooling), as distinct from `custom/skills/` which holds individual skills. Install a package's skills individually; the package's own `CLAUDE.md` is not installed into `~/.claude/rules/`.

---

## Commands

### `/catalog diff`

Compare current `~/.claude/skills/` and `~/.claude/rules/` against top picks.

Steps:
1. Read all `config/skills/*.md` and `config/rules/*.md` tracker files
2. List all dirs in `~/.claude/skills/`
3. List all dirs/files in `~/.claude/rules/`
4. Output three tables:

**Skills diff:**
| Skill | In Top Picks | Installed | Action |
|---|---|---|---|
| diagnose | ✓ | ✓ | keep |
| tdd-workflow | ✓ | ✗ | install |
| caveman | ✗ | ✓ | remove |

**Rules diff:**
| Rule | In Top Picks | Installed | Action |
|---|---|---|---|
| ecc/common/ | ✓ | ✓ | keep |
| ecc/cpp/ | ✗ | ✓ | remove |

---

### `/catalog install <skill-name>`

Install a single skill from its source repo into `~/.claude/skills/`.

Steps:
1. Look up `<skill-name>` in the top picks tracker to find its source path
2. Verify the source dir exists
3. `cp -r <source-path> ~/.claude/skills/<skill-name>/`
4. Update the Status column in the relevant `config/skills/<category>.md` from `not-installed` → `installed`

If source path is ambiguous, check these in order:
1. `custom/skills/<name>/` and `custom/skills/*/<name>/` (SKILL.md present?)
2. `customRepos/*/skills/<name>/` (SKILL.md present?)
3. `repos/everything-claude-code/skills/<name>/` (SKILL.md present?)
4. `repos/skills/skills/<any-category>/<name>/` (SKILL.md present?)
5. `repos/CLI-Anything/skills/<name>/` (SKILL.md present?)

---

### `/catalog install-all`

Install all top-pick skills whose desired status is `installed` but that are missing from `~/.claude/skills/`.

Steps:
1. Read all `config/skills/*.md` tracker files, collect every row where Status = `installed`
2. For each not already present: resolve source path, copy to `~/.claude/skills/`
3. Rows sourced from `custom/skills/*` (including vendored skills like `zoom-out`, `caveman`) copy from the in-repo path, not an external repo. The same applies to `customRepos/*/skills/*` — e.g. every row in `config/skills/shell-scripting.md`
4. Print summary: installed / skipped (already present or source not found) / failed

---

### `/catalog remove <skill-name>`

Remove a skill from `~/.claude/skills/` that is not in the top picks.

Steps:
1. Confirm the skill is NOT in any top picks tracker
2. `rm -rf ~/.claude/skills/<skill-name>/`
3. Print confirmation

---

### `/catalog remove-unlisted`

Remove skills from `~/.claude/skills/` whose desired state is not to be installed — i.e. those absent from every tracker, OR present in a tracker with Status = `not-installed`.

Steps:
1. Build the set of skill names with Status = `installed` from `config/skills/*.md`
2. List all dirs in `~/.claude/skills/`
3. For each dir on disk NOT in that set (unlisted, or tracked as `not-installed`): confirm with user, then remove
4. Print final removed list

---

### `/catalog sync`

Full sync — runs `remove-unlisted` then `install-all` in sequence.

---

### `/catalog status <skill-name> <status>`

Update the Status column for a skill in its tracker file.

Steps:
1. Find which `config/skills/<category>.md` contains the skill
2. Replace the current status value in that row with the new one
3. Valid values: `installed`, `not-installed`

---

### `/catalog audit`

Show a summary of installed vs not-installed across all categories, plus a drift
check of the custom trackers against the filesystem.

Steps:
1. Count `installed`/`not-installed` rows across all `config/skills/*.md` and `config/rules/*.md`.
2. Drift check (custom items only):
   - List skill dirs on disk under `custom/skills/` (including `custom/skills/obsidian/*`)
     and compare against the rows in `config/skills/custom.md`.
   - List rule files under `custom/rules/` and `custom/rules/deprecated/` and compare
     against `config/rules/custom.md`.
   - Flag **on disk but not tracked** and **tracked but path missing** for each.

Output format:
```
Skills:  installed=110  not-installed=63
Rules:   installed=16   not-installed=12

Custom drift:
  on disk, not tracked:   (none)
  tracked, path missing:  (none)
```

---

## Rules Sync

Top picks for rules map to directories in `~/.claude/rules/ecc/`. Read `config/rules/languages.md` for the current keep/remove list — it's the source of truth and changes as picks change, so don't hardcode it here.

To remove an unlisted language rule dir:
```bash
rm -rf ~/.claude/rules/ecc/<lang>/
```

To add a tooling rule (e.g. karpathy-guidelines):
```bash
cp ~/gitClones/dotclaude/repos/oh-my-claudecode/templates/rules/karpathy-guidelines.md ~/.claude/rules/
```

---

## Safety Rules

- Never remove `~/.claude/rules/ecc/common/` — universal rules, always keep
- The Status column in `config/rules/*.md` is the source of truth for what should be installed — don't hardcode exceptions here, re-read the tracker
- Always confirm before bulk removal
- Sources are never deleted — only `~/.claude/` copies are modified
