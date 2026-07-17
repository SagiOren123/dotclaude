## Learned User Preferences

- Prefers catalog tooling kept very simple and easy to debug; distrusts complex or opaque `catalog.ts` behavior that agents keep breaking.
- Catalog tool should be sync-only: parse YAML trackers, then for each row apply `installed` (`true` → create/overwrite, `false` → remove if present).
- When changing catalog, prefers separating unrelated concerns into different branches/PRs or worktrees (e.g. tool/script vs tracker YAML; schema vs skill-description trims).
- Prefers short skill `SKILL.md` frontmatter descriptions to cut always-on context, while keeping definitive trigger/guiding keywords (especially on `*-engineering` skills).
- Prefers catalog roots via `DOTCLAUDE_ROOT` / `CLAUDE_HOME` or home-relative defaults over filesystem marker-walking (`findDotclaudeRoot` / similar).
- Prefers plain TypeScript annotations (`const x: T = …`) for simple object literals over `satisfies` unless literal narrowing is needed.
- Prefers package-level `CLAUDE.md` (e.g. `customRepos/ts-engineering`) stay thin/index-like; detailed examples belong in dedicated skill files, not duplicated in `CLAUDE.md`.

## Learned Workspace Facts

- Catalog sync tool: `custom/skills/catalog/tooling/catalog.ts` — always applies; no dry-run, install/remove/diff/refresh/audit subcommands. Roots: `DOTCLAUDE_ROOT` / `CLAUDE_HOME` or defaults `~/gitClones/dotclaude` and `~/.claude`.
- YAML trackers in `config/skills/*.yaml` and `config/rules/*.yaml` are the source of truth; row fields are `name`, `source` (repo-relative), `path` (`~/.claude`-relative identity), `installed`, optional `description`.
- Only literal boolean `installed: true` installs (missing or non-boolean values count as not installed).
- Catalog sync only manages rows listed in YAML; items on disk but absent from trackers are left alone.
- Skill frontmatter `description` is agent-facing (always-on skill index for selection); catalog YAML `description` is a short human-facing blurb for browsing trackers.
- Engineering skill packages live under `customRepos/python-engineering`, `customRepos/ts-engineering`, and `customRepos/cli-engineering`.
- dotclaude git worktrees for isolated work are placed under `.claude/worktrees/`.
