# Proposed Standard: Qualifying Skills/Rules as Orchestration or Self-Improvement

A one-minute rubric for deciding whether a skill or rule belongs in the cross-cutting `agent-orchestration` picks tracker ([picks-proposal.md](picks-proposal.md)), derived from the patterns in [skill-chaining.md](skill-chaining.md) and [self-improvement.md](self-improvement.md).

## Step 1 — Rule out Triggered/Background Automation

If the skill's whole job is "fire on an external event, run one self-contained thing, stop" (a cron check, a `/loop` poll, a PostToolUse hook) with **no chaining of multiple skills/agents and no artifact left behind for future sessions** — it's plain automation. Log it as out of scope for this tracker and stop here.

## Step 2 — Orchestration checklist

Answer yes/no. A skill needs **2 or more yes** to qualify as Orchestration.

- [ ] **Spawns or coordinates more than one agent/skill invocation** in service of a single task (not just "this skill calls one tool").
- [ ] **Output from one step programmatically feeds the next** — via a task list, a shared file, a return value, or inter-agent messages — not a human manually copy-pasting between sessions.
- [ ] **Has explicit ordering or dependency logic** — sequencing, blocking/unblocking, fan-out/fan-in, or a self-organizing task pool — rather than a single linear script with no branching.
- [ ] **Names a concrete coordination primitive**, not just "use multiple agents" as a vibe — e.g. Claude Code's `Task`/`Teammate` + task dependencies, or (for Cursor) a documented state file + external webhook/automation platform.

**Maturity note** (from the Gen1→Gen3 arc in [skill-chaining.md](skill-chaining.md)): a skill that hard-codes control flow in actual code/schema validation between stages (Gen 2-3) is stronger than one that relies purely on prompt instructions to sequence steps (Gen 1). Prefer promoting the former when both exist for the same use case, but don't disqualify the latter — most catalog skills are prompt-driven by nature.

## Step 3 — Self-Improvement checklist

Answer yes/no. A skill needs **all of the first two, plus at least one of the remaining two** to qualify as Self-Improvement.

- [ ] **Running it changes a stored artifact** (a skill file, rule file, memory file, or config entry) that will be read again in a **future** session — not just this session's context.
- [ ] **The write is triggered by an observed outcome** (a correction, a mistake repeated, a successful new approach) rather than being static, pre-written documentation.
- [ ] **Has a maintenance/curation mechanism** to prevent staleness — confidence tagging, an archive step, a periodic review ritual, or a size cap that forces trimming. (Per [self-improvement.md](self-improvement.md): "a 30-line file with sharp entries outperforms a 200-line file of stale ones.")
- [ ] **The write is agent-initiated**, not purely a human editing a file by hand and asking the agent to reread it.

A skill can be **both** Orchestration and Self-Improvement (e.g. a pipeline whose final stage writes a learning back into memory) — tag it with both in the tracker.

## Step 4 — Tool tag

Tag every entry `[Claude Code]`, `[Cursor]`, or `[Both]` (tool-agnostic principle/pattern, not tied to a specific primitive). This matters because, per the research, **Cursor currently has zero cataloged skills in either category** — every existing candidate in this catalog is Claude Code-specific. A "Both" or "Cursor" tag on a genuinely new find is worth more than another Claude Code entry.

## Worked example

`team-agent-orchestration` (existing `ai-agents` skill, uncatalogued in top picks): "Team-based orchestration for agent squads — work items, ownership, agent Kanban, merge gates."

- Step 1: not pure triggered automation — clearly coordinates multiple agents. Continue.
- Step 2: spawns multiple agents (yes), output feeds via shared work items (yes), has ownership/merge-gate dependency logic (yes) → **3/4, qualifies as Orchestration.**
- Step 3: no evidence it writes a persistent cross-session artifact based on outcomes → does not qualify as Self-Improvement.
- Step 4: `[Claude Code]` (built on Claude Code's Task/team primitives).

Result: **Orchestration, Claude Code** — a strong candidate for [picks-proposal.md](picks-proposal.md).
