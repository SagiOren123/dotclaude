# Skill & Rules Catalog Reference

My personal curated catalogs live under:

| Resource | Path |
|---|---|
| Config root | `~/gitClones/dotclaude/config/` |
| Skills catalog | `~/gitClones/dotclaude/config/skills/` |
| Rules catalog | `~/gitClones/dotclaude/config/rules/` |
| Skills top picks | `~/gitClones/dotclaude/config/picks/skills/` |
| Rules top picks | `~/gitClones/dotclaude/config/picks/rules/` |
| Master index | `~/gitClones/dotclaude/config/INDEX.md` |

## When to Consult

- User asks "what skills do I have available?" or "what can you do?" → read `picks/skills/*.md`
- User wants to install, remove, or sync skills/rules → invoke the `catalog` skill
- Suggesting a skill for a task → check if it exists in the top picks before recommending installation
- User asks about rules for a language or domain → check the rules catalog category README

## Catalog Structure

### Skills (`config/skills/`)

12 categories, each with a `README.md` listing all available skills:
`ai-agents`, `frontend`, `backend`, `testing`, `security`, `devops`, `languages`, `content-writing`, `product-management`, `cli-tools`, `productivity`, `engineering-workflow`

Top picks tracker: `picks/skills/<category>.md` — top 5 per category with Status column.

### Rules (`config/rules/`)

6 categories: `universal`, `languages`, `web`, `tooling`, `cursor`, `domain-specific`

Top picks tracker: `picks/rules/<category>.md` — top 5 per category with Status column.

## Status Values

| Status | Meaning |
|---|---|
| `active` | Installed and actively using |
| `exploring` | Installed, evaluating |
| `paused` | Was installed, temporarily removed |
| `not-installed` | In top picks but not yet in `~/.claude/` |

## Source Paths (for installation)

| Source | Path |
|---|---|
| ECC skills | `~/gitClones/dotclaude/everything-claude-code/skills/<name>/` |
| Matt Pocock skills | `~/gitClones/dotclaude/skills/skills/<category>/<name>/` |
| CLI-Anything skills | `~/gitClones/dotclaude/CLI-Anything/skills/<name>/` |
| PM skills | `~/gitClones/dotclaude/pm-skills/<name>/` |
| ECC rules | `~/gitClones/dotclaude/everything-claude-code/rules/<lang>/` |
| OMC template rules | `~/gitClones/dotclaude/oh-my-claudecode/templates/rules/` |
