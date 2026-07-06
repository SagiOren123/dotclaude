# Skill & Rules Catalog Reference

My personal curated catalogs live under:

| Resource | Path |
|---|---|
| Config root | `~/gitClones/dotclaude/config/` |
| Skills top picks | `~/gitClones/dotclaude/config/skills/*.md` (one tracker file per category) |
| Rules top picks | `~/gitClones/dotclaude/config/rules/*.md` (one tracker file per category) |
| Master index | `~/gitClones/dotclaude/config/INDEX.md` |

There is no separate full-catalog layer — `config/skills/` and `config/rules/` hold only the curated tracker files plus an `INDEX.md`. Each tracker is a table (rank, name, why, source, path, **Status**).

## When to Consult

- User asks "what skills do I have available?" or "what can you do?" → read `config/skills/*.md`
- User wants to install, remove, or sync skills/rules → invoke the `catalog` skill
- Suggesting a skill for a task → check if it exists in the top picks before recommending installation
- User asks about rules for a language or domain → check `config/rules/<category>.md`

## Catalog Structure

### Skills (`config/skills/`)

14 categories, each a top-picks tracker: `ai-agents`, `frontend`, `backend`, `testing`, `security`, `devops`, `languages`, `content-writing`, `product-management`, `cli-tools`, `productivity`, `engineering-workflow`, `custom`, plus cross-cutting `matt-pocock` and `agent-orchestration`.

### Rules (`config/rules/`)

6 categories: `universal`, `languages`, `web`, `tooling`, `domain-specific`, `custom`.

## Status Values

| Status | Meaning |
|---|---|
| `enabled` | Installed and in regular use |
| `disabled` | Not currently installed — whether never evaluated, evaluated and declined (rejection reasoning, if any, is in that row's "Why" column), or intentionally turned off |

## Source Paths (for installation)

| Source | Path |
|---|---|
| ECC skills | `~/gitClones/dotclaude/repos/everything-claude-code/skills/<name>/` |
| Matt Pocock skills | `~/gitClones/dotclaude/repos/skills/skills/<category>/<name>/` |
| CLI-Anything skills | `~/gitClones/dotclaude/repos/CLI-Anything/skills/<name>/` |
| PM skills | `~/gitClones/dotclaude/repos/pm-skills/<name>/` |
| ECC rules | `~/gitClones/dotclaude/repos/everything-claude-code/rules/<lang>/` |
| OMC template rules | `~/gitClones/dotclaude/repos/oh-my-claudecode/templates/rules/` |
