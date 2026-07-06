# Draft: `picks/skills/agent-orchestration.md` (cross-cutting tracker)

**Applied 2026-07-06** — this content is now live at [`config/picks/skills/agent-orchestration.md`](../../config/picks/skills/agent-orchestration.md) and linked from `config/INDEX.md`. Kept here as the historical record of the proposal; edit the real file going forward, not this one. It adapts the `matt-pocock.md` precedent (a picks tracker that pulls from multiple sources rather than one category) with two added columns — **Tag** and **Tool** — since that distinction is the entire point of this tracker (see [proposed-standard.md](proposed-standard.md)).

All candidates below were sourced from the existing `config/skills/ai-agents/README.md` (none are Cursor-specific — see the gap noted in [README.md](README.md)) and run through the Step 1-4 rubric. `Status` reflects `~/.claude/skills/` as of 2026-07-06 — **re-run `/catalog diff` before applying**, since this may be stale by the time it's acted on.

---

## Proposed content

```markdown
# Agent Orchestration & Self-Improvement (cross-cutting)

Skills that chain multiple agents into a pipeline, or make the system improve its own
config/skills/memory over time. Pulled from ai-agents and other categories per the rubric
in research/agent-orchestration/proposed-standard.md. Cross-cutting like matt-pocock.md —
not a replacement for the ai-agents category, a curation layer on top of it.

| # | Skill | Tag | Tool | Why | Source | Path | Status |
|---|---|---|---|---|---|---|---|
| 1 | team-agent-orchestration | Orchestration | Claude Code | Work items, ownership, agent Kanban, merge gates — the most direct match for "chain skills into a pipeline" | ECC | `repos/everything-claude-code/skills/team-agent-orchestration/` | not-installed |
| 2 | claude-devfleet | Orchestration | Claude Code | Plan, dispatch parallel agents in isolated worktrees, monitor — closest to the Cursor "parallel worktree" feature but with native task tracking | ECC | `repos/everything-claude-code/skills/claude-devfleet/` | not-installed |
| 3 | team-builder | Orchestration | Claude Code | Interactive picker for composing and dispatching parallel teams — lowers the barrier to using pattern 1 (Parallel Specialists) from skill-chaining.md | ECC | `repos/everything-claude-code/skills/team-builder/` | not-installed |
| 4 | team | Orchestration | Claude Code | N coordinated agents on a shared task list via Claude Code's implicit agent teams — the general-purpose version of pattern 2 (Pipeline) | oh-my-claudecode | `repos/oh-my-claudecode/skills/team/` | not-installed |
| 5 | sciomc | Orchestration | Claude Code | Parallel scientist agents with AUTO mode — a fan-out/fan-in instance for analysis tasks | oh-my-claudecode | `repos/oh-my-claudecode/skills/sciomc/` | not-installed |
| 6 | council | Orchestration | Claude Code | Multi-agent consensus decision-making — the "adversarial judge" pattern (Gen 2) applied to decisions rather than code review | ECC | `repos/everything-claude-code/skills/council/` | not-installed |
| 7 | parallel-execution-optimizer | Orchestration | Claude Code | Concurrent agents, batched tool calls, isolated worktrees purely for throughput — closest catalog match to Cursor's "8 parallel agents via git worktrees" | ECC | `repos/everything-claude-code/skills/parallel-execution-optimizer/` | not-installed |
| 8 | ralph | Orchestration | Claude Code | Self-referential loop with a configurable verification reviewer — a packaged instance of the doer/judge (Gen 2) pattern from skill-chaining.md | oh-my-claudecode | `repos/oh-my-claudecode/skills/ralph/` | not-installed |
| 9 | ralplan | Orchestration | Claude Code | Consensus planning entrypoint that gates vague ralph/autopilot/team requests — the Plan Approval pattern, packaged | oh-my-claudecode | `repos/oh-my-claudecode/skills/ralplan/` | not-installed |
| 10 | dynamic-workflow-mode | Both | Claude Code | Task-local harnesses + eval gates *and* reusable skill extraction — qualifies on both rubrics at once | ECC | `repos/everything-claude-code/skills/dynamic-workflow-mode/` | not-installed |
| 11 | agentic-os | Both | Claude Code | Persistent multi-agent OS with file-based memory — orchestration infrastructure whose memory layer is also self-improvement infrastructure | ECC | `repos/everything-claude-code/skills/agentic-os/` | not-installed |
| 12 | learner | Self-Improvement | Claude Code | Extracts a learned skill from the current conversation — the closest catalog match to the community-requested "autonomous skill creation" from GitHub issue #57830 | oh-my-claudecode | `repos/oh-my-claudecode/skills/learner/` | not-installed |
| 13 | self-improve | Self-Improvement | Claude Code | Autonomous evolutionary code improvement with tournament selection — an agent-initiated, outcome-triggered rewrite loop | oh-my-claudecode | `repos/oh-my-claudecode/skills/self-improve/` | not-installed |
| 14 | continuous-learning-v2 | Self-Improvement | Claude Code | Continuous learning patterns for agents that improve over time — general-purpose complement to the `Learnings.md` pattern in self-improvement.md | ECC | `repos/everything-claude-code/skills/continuous-learning-v2/` | not-installed |
| 15 | autoresearch | Self-Improvement | Claude Code | Stateful single-mission improvement loop with a strict evaluator contract and decision logs — the "maintenance mechanism" half of the Self-Improvement rubric, packaged | oh-my-claudecode | `repos/oh-my-claudecode/skills/autoresearch/` | not-installed |
| 16 | writer-memory | Self-Improvement | Claude Code | Agentic memory for writers (characters, relationships, scenes, themes) — niche, but a clean worked example of a domain-scoped `Learnings.md`-style file | oh-my-claudecode | `repos/oh-my-claudecode/skills/writer-memory/` | not-installed |
```

## Explicitly excluded (applied Step 1 of the rubric)

- `continuous-agent-loop`, `autonomous-agent-harness` — read as Triggered/Background Automation (keep long-running loops alive) rather than chaining distinct skills or writing a persistent cross-session artifact. Re-evaluate if their descriptions turn out to include either.
- `agent-architecture-audit`, `cost-tracking`, `token-budget-advisor`, `context-budget` — diagnostic/observability tools, not orchestration or self-improvement themselves.

## The Cursor gap

No entry in this draft is Cursor-specific, because **no Cursor-targeted orchestration or self-improvement skill exists anywhere in this catalog.** Per [skill-chaining.md](skill-chaining.md) and [self-improvement.md](self-improvement.md), the community patterns that would need to be packaged as a new custom skill (`custom/skills/`) are:

- A Cursor "Memory Bank" setup skill (scaffolds `.cursor/memory/` + the `.cursorrules` read/write ritual).
- A Cursor two-file autonomous-loop skill (scaffolds `project_config.md` + `workflow_state.md` per the kleosr pattern).

Neither exists yet. This is a build opportunity, not a cataloging one — flagging it here rather than inventing placeholder rows.
