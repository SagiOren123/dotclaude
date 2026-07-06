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
| ECC rules (lang) | `~/gitClones/dotclaude/repos/everything-claude-code/rules/<lang>/` |
| OMC template rules | `~/gitClones/dotclaude/repos/oh-my-claudecode/templates/rules/<name>.md` |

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
4. Update the Status column in the relevant `config/skills/<category>.md` from `disabled` → `enabled`

If source path is ambiguous, check these in order:
1. `repos/everything-claude-code/skills/<name>/` (SKILL.md present?)
2. `repos/skills/skills/<any-category>/<name>/` (SKILL.md present?)
3. `repos/CLI-Anything/skills/<name>/` (SKILL.md present?)

---

### `/catalog install-all`

Install all top-pick skills with status `disabled`.

Steps:
1. Read all `config/skills/*.md` tracker files, collect every row where Status = `disabled`
2. For each: resolve source path, copy to `~/.claude/skills/`, update status to `enabled`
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
1. Build list of all top-pick skill names from `config/skills/*.md` tracker files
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
1. Find which `config/skills/<category>.md` contains the skill
2. Replace the current status value in that row with the new one
3. Valid values: `enabled`, `disabled`

---

### `/catalog audit`

Show a summary of what's enabled vs disabled across all categories.

Output format:
```
Skills:  enabled=102  disabled=71
Rules:   enabled=16  disabled=12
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
- `obsidian-session-log.md` and `skill-catalog-ref.md` are currently `disabled` in `config/rules/custom.md` and removed from `~/.claude/rules/` — if either is set back to `enabled`, reinstall it and add it back to this list as a "never remove" entry
- Always confirm before bulk removal
- Sources are never deleted — only `~/.claude/` copies are modified
