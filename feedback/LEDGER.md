# Feedback ledger

Append-only. One row per decision taken in `/retro`. Never edit or delete a row: to change a decision, append a new row for the same key (the last row wins). The miner (`config/skills/retro/scripts/feedback-mine`) reads this file and reports any decided key that comes back after its date.

- **Key:** exactly as `feedback-mine` prints it, e.g. `pipe: uvx ruff -> uvx mypy`, `fail: grep -> head`, `script: …`, or `correction: <theme>` for a group of user corrections.
- **Decision:** what was done about it:
  - `script`: a repeated command or snippet became a script; Target is its path.
  - `rule`: a preference became one rule line in its single home: `config/rules/*.md` if it spans projects, otherwise that project's root `CLAUDE.md`. Target is the file.
  - `lint`: a code pattern became a rule in the project's linter. Target is the rule file.
  - `hook`: a rule kept being broken, so a PreToolUse hook now blocks it. Target is the hook.
  - `dismiss`: not worth acting on; Note says why.
- The rule, script or hook itself lives at Target. This file only records the decision; it does not restate the fix.

Design and evidence: `assay/research/2026-10-04-mistake-log/`.

| Date | Key | Sessions | Decision | Target | Note |
|---|---|---|---|---|---|
| 2026-10-05 | `correction: revert` | ~8 | rule | `config/rules/engineering-discipline.md` §1 | Excerpts: "stop stop stop, revert all", "no no no no revert these", "no no revert those u modified", "revert" ×3. Missing: the user's agreed scope before wide edits; readback existed only for subagents (`delegation.md`). Fix: one-line readback before long/wide inline work. |
| 2026-10-05 | `correction: stop` | 4 | rule | `config/rules/engineering-discipline.md` §1 | Excerpts: "stop all", "stop stop , hold ur horses please review me the @research/…", "dont do it now add a tsk" (asked for a task, agent started a full research run). Same missing info and same line as `correction: revert`. |
