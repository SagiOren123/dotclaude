---
name: retro
description: Review repeated failures, repeated commands and user corrections mined from past sessions, decide each one with the user, and record the decision. Run weekly, or when the session-start notice says candidates are open.
disable-model-invocation: true
---

# Retro

A feedback loop only works if someone reads it. This is the reading.

## Steps

1. **Refresh the candidates:** run `~/.claude/skills/retro/scripts/feedback-mine -o ~/.claude/logs/feedback-candidates.md`, then read that file. Read `~/gitClones/dotclaude/feedback/LEDGER.md` for past decisions.
2. **Check recurrences first.** A row marked ⚠ under "Recurrence after a decision" means a fix didn't hold. Escalate it one rung on the ladder below, or say why not.
3. **Group the correction prompts by theme.** Two or more sessions on the same theme make a candidate keyed `correction: <theme>`. Quote the excerpts to the user; never guess a theme they didn't express.
4. **For each open candidate**, propose exactly one decision and ask the user. Batch the questions, at most 5 at a time, most sessions first.
   - `script`: a repeated command or snippet. Write the script in the project's `bin/` if it is project-specific, or in a dotclaude skill's `scripts/` if it spans projects.
   - `rule`: a preference. Add **one line** in its single home: `~/gitClones/dotclaude/config/rules/*.md` if it spans projects, otherwise that project's root `CLAUDE.md`. Every rule line is loaded into every session, so prefer a script, a lint or a hook when one works.
   - `lint`: a code pattern the agent keeps writing, or a rule it keeps breaking in code. Add a rule to the project's linter (ast-grep, ruff, eslint) so every run catches it without a reminder.
   - `hook`: a rule already exists and is still broken. Add a PreToolUse hook that blocks it (`config/hooks/`, wired in `~/.claude/settings.json`).
   - `dismiss`: noise, a one-off, or not worth the cost. Record why.
5. **Make the agreed fixes.** Then append one ledger row per decision: `| YYYY-MM-DD | \`key\` | sessions | decision | target | note |`. Copy the key exactly from the candidates file. Never edit or delete existing rows. The note names the information that was missing and the system change that fixes it, not who erred.
6. **Re-run the miner** so the candidates file and the session-start notice reflect the decisions. Report: the decisions taken, the files changed, and what is still open.

## Rules

- **The ledger records decisions, not fixes.** The fix lives at its target; the ledger points to it.
- **Rule of three:** keys only become candidates after 3 or more distinct sessions (corrections after 2). A one-off that looks important is still a one-off.
- **A new lint or hook gets gamed.** The agent may delete, rename or reword the code to pass it. When its key recurs, check how the agent satisfied the check before escalating, and tighten the check.
- **Dismissing is a valid outcome.** A short list that gets read beats a long one that doesn't.
- **Changes to dotclaude are left uncommitted** for the user to review.
