# Agent Orchestration & Self-Improvement — Research

Research into how Claude Code and Cursor are used in practice for (a) chaining skills/agents into pipelines and (b) building agents that improve their own configuration over time — and a proposal for how to surface this cross-cutting theme in the dotclaude catalog.

This folder is the output of a `/grill-with-docs` session that resolved the scope and vocabulary below before any research began; see `dotclaude/CONTEXT.md` for the canonical glossary entries.

**Status: applied 2026-07-06.** [picks-proposal.md](picks-proposal.md) is now live at `config/picks/skills/agent-orchestration.md` (linked from `config/INDEX.md`). This folder remains the research record; edit the real picks file going forward, not the draft here.

## Definitions

- **Skill Chaining / Orchestration** (primary focus of this research) — composing multiple discrete skills/subagents into a pipeline where one step's output feeds the next, replacing a sequence of manual invocations with one.
- **Triggered/Background Automation** (secondary, contextual only) — hooks, cron, `/loop`-style jobs that fire on an external event with no human kicking off each step. Mentioned where it overlaps with chaining, not researched as its own track.
- **Self-Improvement** — the agent system (skills, rules, memory, config) changes its own future behavior based on past experience, so a later session benefits without the human re-specifying anything.

Tool scope: **Claude Code and Cursor only.**

## Contents

- [skill-chaining.md](skill-chaining.md) — findings on orchestration/chaining, Claude Code + Cursor.
- [self-improvement.md](self-improvement.md) — findings on self-improving agent patterns, Claude Code + Cursor.
- [proposed-standard.md](proposed-standard.md) — rubric for qualifying a skill/rule as "orchestration" or "self-improvement" type.
- [picks-proposal.md](picks-proposal.md) — draft cross-cutting picks tracker (`picks/skills/agent-orchestration.md`-shaped), not yet applied.
- [sources.md](sources.md) — every source consulted, with what it contributed.

## Headline findings

1. **Claude Code has a native multi-agent orchestration primitive** (`Task` + `Teammate`, shared task list with dependencies, per-agent inboxes) that this very session used directly (`TaskCreate`/`TaskUpdate`/`TaskList`). Cursor has no equivalent — chaining there means either a hand-maintained state-machine file, or external automation (Background Agents API + n8n/Make/Zapier).
2. **Claude Code has native self-improvement** via auto memory (writes itself, no setup). Cursor has no built-in equivalent — the closest community pattern (Memory Bank) is fully manual to populate and update.
3. **The dotclaude catalog already has most of the raw material for the "orchestration" side** — `config/skills/ai-agents/README.md` lists `team-agent-orchestration`, `team`, `team-builder`, `claude-devfleet`, `dynamic-workflow-mode`, and for self-improvement `learner`, `self-improve`, `continuous-learning-v2`, `agentic-os` — none of which are in the current top-10 picks (`config/picks/skills/ai-agents.md`). This is a curation gap, not a research gap.
4. **No Cursor-specific chaining or self-improvement skill exists in this catalog at all.** Every candidate found (see [picks-proposal.md](picks-proposal.md)) is Claude Code-specific.
