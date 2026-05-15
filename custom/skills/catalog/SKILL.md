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
| Skills top picks | `~/gitClones/dotclaude/config/picks/skills/` |
| Rules top picks | `~/gitClones/dotclaude/config/picks/rules/` |
| Skills catalog | `~/gitClones/dotclaude/config/skills/` |
| Rules catalog | `~/gitClones/dotclaude/config/rules/` |
| Installed skills | `~/.claude/skills/` |
| Installed rules | `~/.claude/rules/` |

## Source Paths

| Source | Path pattern |
|---|---|
| ECC skills | `~/gitClones/dotclaude/repos/everything-claude-code/skills/<name>/` |
| Matt Pocock skills | `~/gitClones/dotclaude/repos/skills/skills/<category>/<name>/` |
| CLI-Anything skills | `~/gitClones/dotclaude/repos/CLI-Anything/skills/<name>/` |
| PM skills | `~/gitClones/dotclaude/repos/pm-skills/<name>/` |
| ECC rules (lang) | `~/gitClones/dotclaude/repos/everything-claude-code/rules/<lang>/` |
| OMC template rules | `~/gitClones/dotclaude/repos/oh-my-claudecode/templates/rules/<name>.md` |

---

## Commands

### `/catalog diff`

Compare current `~/.claude/skills/` and `~/.claude/rules/` against top picks.

Steps:
1. Read all `picks/skills/*.md` and `picks/rules/*.md` tracker files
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
4. Update the Status column in the relevant `picks/skills/<category>.md` from `not-installed` → `active`

If source path is ambiguous, check these in order:
1. `repos/everything-claude-code/skills/<name>/` (SKILL.md present?)
2. `repos/skills/skills/<any-category>/<name>/` (SKILL.md present?)
3. `repos/CLI-Anything/skills/<name>/` (SKILL.md present?)

---

### `/catalog install-all`

Install all top-pick skills with status `not-installed`.

Steps:
1. Read all `picks/skills/*.md` tracker files, collect every row where Status = `not-installed`
2. For each: resolve source path, copy to `~/.claude/skills/`, update status to `active`
3. Print summary: installed / skipped (source not found) / failed

---

### `/catalog remove <skill-name>`

Remove a skill from `~/.claude/skills/` that is not in the top picks.

Steps:
1. Confirm the skill is NOT in any top picks tracker
2. `rm -rf ~/.claude/skills/<skill-name>/`
3. Print confirmation

---

### `/catalog remove-unlisted`

Remove all skills from `~/.claude/skills/` that do not appear in any top picks tracker.

Steps:
1. Build list of all top-pick skill names from `picks/skills/*.md` tracker files
2. List all dirs in `~/.claude/skills/`
3. For each installed skill not in top picks: confirm with user, then remove
4. Print final removed list

---

### `/catalog sync`

Full sync — runs `remove-unlisted` then `install-all` in sequence.

---

### `/catalog status <skill-name> <status>`

Update the Status column for a skill in its tracker file.

Steps:
1. Find which `picks/skills/<category>.md` contains the skill
2. Replace the current status value in that row with the new one
3. Valid values: `active`, `exploring`, `paused`, `not-installed`

---

### `/catalog audit`

Show a summary of what's active, exploring, paused, and not-installed across all categories.

Output format:
```
Skills:  active=11  exploring=0  paused=0  not-installed=49
Rules:   active=22  exploring=0  paused=0  not-installed=7
```

---

## Rules Sync

Top picks for rules map to directories in `~/.claude/rules/ecc/`.

**Languages to keep** (in top picks): `typescript`, `python`, `golang`, `rust`, `kotlin`
**Languages to remove** (not in top picks): `cpp`, `csharp`, `dart`, `java`, `perl`, `php`, `swift`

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
- Never remove `~/.claude/rules/obsidian-session-log.md` — active session logging rule
- Never remove `~/.claude/rules/skill-catalog-ref.md` — catalog reference rule, required for catalog awareness
- Always confirm before bulk removal
- Sources are never deleted — only `~/.claude/` copies are modified
