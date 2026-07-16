# Skill & Rules Catalog Reference

My personal curated catalogs live under:

| Resource | Path |
|---|---|
| Config root | `~/gitClones/dotclaude/config/` |
| Skills tracker | `~/gitClones/dotclaude/config/skills/*.yaml` (one tracker file per category) |
| Rules tracker | `~/gitClones/dotclaude/config/rules/*.yaml` (one tracker file per category) |
| Master index | `~/gitClones/dotclaude/config/INDEX.md` |

There is no separate full-catalog layer — `config/skills/` and `config/rules/` hold only the curated YAML tracker files plus an `INDEX.md`. Each tracker has a top-level `entries:` list whose rows carry `name`, `path` (source), `install` (target under `~/.claude/`, and the row identity), `source`, `why`, and **`status`**. A row's `path` is the sole source locator — there is no path
template to derive; `source` is a display-only label.

## When to Consult

- User asks "what skills do I have available?" or "what can you do?" → read `config/skills/*.yaml`
- User wants to install, remove, or sync skills/rules → invoke the `catalog` skill
- Suggesting a skill for a task → check if it exists in the catalog before recommending installation
- User asks about rules for a language or domain → check `config/rules/<category>.yaml`

## Catalog Structure

### Skills (`config/skills/`)

Categories each as a YAML tracker: `ai-agents`, `frontend`, `backend`, `testing`, `security`, `devops`, `languages`, `content-writing`, `product-management`, `cli-tools`, `productivity`, `engineering-workflow`, `custom`, plus cross-cutting `agent-orchestration`, and language packages `typescript`, `python`, `shell-scripting`.

### Rules (`config/rules/`)

6 categories: `universal`, `languages`, `web`, `tooling`, `domain-specific`, `custom`.

## Status Values

| Status | Meaning |
|---|---|
| `installed` | Sync should keep it present in `~/.claude/` |
| `not-installed` | Sync should leave it out (never evaluated, declined, or intentionally off — rationale in `why` when present) |
