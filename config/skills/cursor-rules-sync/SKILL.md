---
name: cursor-rules-sync
description: Copy installed Claude Code rules into a project's .cursor/rules/*.mdc. Use when adapting ~/.claude/rules for Cursor, or refreshing generated .mdc files.
disable-model-invocation: true
argument-hint: "[project]"
---

# Cursor rules sync

Run `~/.claude/skills/cursor-rules-sync/scripts/sync-cursor-rules [project]` (default: current directory) and relay the files it copied.

Each `~/.claude/rules/<name>.md` becomes `<project>/.cursor/rules/<name>.mdc` with `alwaysApply: true`, matching how Claude loads a rule that has no `paths:`. Same-named `.mdc` files are overwritten. Rule frontmatter (such as `paths:`) is copied as-is, not translated, so keep Claude rules frontmatter-free.

The Claude rules stay the source of truth: edit those, then re-run.
