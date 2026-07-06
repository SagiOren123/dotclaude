# Skill Chaining / Orchestration

Composing multiple discrete skills/subagents into a pipeline where one step's output feeds the next — replacing a sequence of manual invocations with one. See [README.md](README.md) for the full definition and how this differs from triggered/background automation.

Sources: [1]-[10] in [sources.md](sources.md).

## Claude Code

### The core primitive: Task + Teammate

Claude Code has two ways to spawn additional agents ([source 1](https://gist.github.com/kieranklaassen/4f2aba89594a4aea4ad64d753984b2ea)):

| | `Task` (subagent) | `Task` + `team_name` + `name` (teammate) |
|---|---|---|
| Lifespan | Until task completes | Until shutdown requested |
| Communication | Return value | Inbox messages (JSON files) |
| Task list access | None | Shared task list with dependencies |
| Coordination | One-off | Ongoing, peer-to-peer |

A **team** has a leader (whoever calls `spawnTeam`) and teammates that join, each with their own inbox. Teammates can message each other directly — not routed through the leader — which is the actual mechanical difference between "subagents" (isolated contractors that report back) and "agent teams" (peers that coordinate) that the community write-ups ([source 4](https://alirezarezvani.medium.com/from-subagents-to-agent-teams-claude-codes-multi-agent-leap-and-what-i-actually-change-97edf83a4d5e)) describe.

Six concrete orchestration patterns documented against this primitive ([source 1](https://gist.github.com/kieranklaassen/4f2aba89594a4aea4ad64d753984b2ea)):

1. **Parallel Specialists (Leader Pattern)** — spawn N reviewers (security, performance, simplicity) simultaneously against the same PR, each reports to the leader's inbox, leader synthesizes.
2. **Pipeline (Sequential Dependencies)** — `TaskCreate` a chain of stages (Research → Plan → Implement → Test → Review), wire them with `TaskUpdate({ addBlockedBy: [...] })`, spawn workers that poll and claim as tasks unblock. **This is the exact same primitive this session used** (`TaskCreate`/`TaskUpdate`/`TaskList`) — the dotclaude ECC rules' "Research → Plan → TDD → Review → Commit" workflow ([development-workflow.md](../../../.claude/rules/ecc/common/development-workflow.md) equivalent) is a pipeline pattern that could be wired this way instead of run as five manual skill invocations.
3. **Swarm (Self-Organizing)** — create a pool of independent tasks with no dependencies, spawn N identical workers that race to claim tasks (`TaskList` → find `pending`+unowned → claim → do work → complete → repeat). Natural load-balancing without a central dispatcher.
4. **Research + Implementation** — a synchronous `Task` call returns research findings directly into the parent's context, which is then interpolated into the next `Task`'s prompt. Simplest chaining form — no team/task-list machinery needed.
5. **Plan Approval Workflow** — a teammate spawned with `mode: "plan"` sends a `plan_approval_request`; the leader must `approvePlan`/`rejectPlan` before the teammate proceeds. Formalizes the plan-mode gate this very session went through.
6. **Coordinated Multi-File Refactoring** — tasks scoped to non-overlapping files, with a final "update specs" task blocked on multiple upstream tasks (`addBlockedBy: ["1", "2"]`) — a fan-in pattern for refactors.

Built-in agent types available as chain steps: `Bash`, `Explore` (read-only, haiku, "quick"/"medium"/"very thorough" modes), `Plan`, `general-purpose`, `claude-code-guide`, `statusline-setup` — plus whatever custom subagents/plugin agents (e.g. `compound-engineering:review:security-sentinel`) a project registers.

### Pipeline design patterns (framework-agnostic, apply to any skill system)

From [source 2](https://www.mindstudio.ai/blog/how-to-build-skill-system-claude-code-chaining-pipelines), on designing skills to actually compose:

- **Consistent output envelope** — every skill returns `{ status, data, meta }`, not a bare string, so the next skill in the chain doesn't need Claude to bridge mismatched shapes.
- **Semantic field naming** — normalize the field name for "the text to process next" across skills (`content`, not sometimes `results` and sometimes `text`).
- **Narrow skills only** — "search and summarize" is two skills, not one; narrow skills are reusable across pipelines.
- **Pass references for large state, not raw content** — save large intermediate output to a store and pass an ID, to avoid exhausting the context window across a long chain.
- **Named pipeline patterns**: Linear Chain (A→B→C→D), Fan-Out/Fan-In (one search → N parallel fetches → one merge), Conditional Branch (Claude decides the next skill from output), Feedback Loop (generate → evaluate → regenerate, **always cap iterations**), Nested Agent Call (a skill delegates an entire subtask to another agent — this is what Claude Code's `Task` tool does natively).

### Harness maturity arc

[Source 3](https://pub.towardsai.net/from-claude-code-skills-to-adversarial-subagent-orchestrators-to-the-claude-agent-sdk-three-e1dedfd067b1) frames three generations of the same pipeline, useful as a maturity ladder when evaluating how "chained" a catalog skill actually is:

1. **Gen 1 — fragile prompt chain.** A sequence of Claude Code skills, shared context in memory, feedback loops not always followed.
2. **Gen 2 — adversarial doer/judge.** Every worker gets an independent judge subagent with its own isolated context window that never touches the original task, grading hard with a bounded retry count. Key idea: an LLM should not grade its own output — the judge needs a clean context.
3. **Gen 3 — deterministic state machine.** Control flow moves out of the prompt and into actual code (Python state machine on the Claude Agent SDK) with schema validation (Pydantic) between stages. "Prompts alone are vibes; Python is control flow" — orchestration logic that matters should not live entirely in natural-language instructions.

## Cursor

Cursor has no single built-in team/task primitive equivalent to Claude Code's `Teammate`/`Task` system as of this research. Chaining in Cursor is achieved through three distinct mechanisms, roughly in order of how much external tooling they require:

### 1. Manual role-coordination (native, no setup)

Run separate Composer/Agent sessions with role-specific prompts ("Act as a Senior Software Architect...", "Act as a Backend Developer...") and manually carry output from one session into the next ([source 8](https://medium.com/@abhishek97.edu/building-autonomous-multi-agent-systems-with-cursor-2-0-from-manual-to-fully-automated-04397c1831af)). Cursor 2.0's parallel execution (up to 8 agents via git worktrees) lets independent roles (frontend/backend) run concurrently, but the human is the coordinator moving output between sessions — there's no inbox/task-list primitive doing it automatically.

### 2. File-based state machine (`.cursor/rules` + a workflow file)

The most-cited community pattern (kleosr's Cursor-forum guide, [source 7](https://forum.cursor.com/t/guide-a-simpler-more-autonomous-ai-workflow-for-cursor-new-update/70688), 27.8k views) reduces orchestration to two files:

- `project_config.md` — the stable "constitution" (goal, tech stack, key conventions). Set once.
- `workflow_state.md` — the dynamic loop driver: current phase (Analyze → Blueprint → Construct → Validate), the plan, the rules for using tools, and a running log.

The loop is: **read** `workflow_state.md` → **interpret** which rule applies to the current state → **act** → **write the new state back**. This is a chaining mechanism because "phase" transitions are effectively pipeline stages, entirely mediated through a file Cursor reads and rewrites every iteration — no external orchestrator needed, at the cost of it being much more fragile than Claude Code's structured task/inbox system (a state machine driven by prompt-interpretation of a markdown file, not by code).

### 3. Programmatic orchestration (Background Agents API + external automation)

For actual multi-agent automation without a human relaying output, Cursor requires external tooling ([source 8](https://medium.com/@abhishek97.edu/building-autonomous-multi-agent-systems-with-cursor-2-0-from-manual-to-fully-automated-04397c1831af)):

- **Cursor Background Agents API** (`POST https://api.cursor.com/v0/agents`) — programmatic agent dispatch, usage-priced separately from Cursor Pro. Each agent runs in its own git worktree/branch and fires a webhook on completion.
- **An automation platform sits in the middle** (n8n self-hosted, Make.com, or Zapier) acting as the actual pipeline engine: it receives the completion webhook, decides the next agent to trigger (often via a "PM Agent" step that reads the prior output and picks the next role), and calls the Background Agents API again.
- Concretely this looks like: Architect agent → webhook → PM agent decides "trigger Frontend + Backend in parallel" → both complete → webhooks → PM triggers QA → Security → final review. The **orchestration logic itself lives outside Cursor**, in the automation platform's workflow definition, not in a Cursor-native primitive.

### Practical rules-first workflow (single-agent, but chaining-adjacent)

[Source 6](https://blog.tomaszgil.me/enhancing-software-engineering-workflow-with-cursor-background-agents) documents a simpler cascade that doesn't need multi-agent machinery at all: background agent (biggest changes, ~50% of a feature) → in-editor agent (medium adjustments) → inline edits (small fixes) as a manually-driven refinement chain, with the rules file treated as a living document ("each time you correct an agent, ask: should this become a new rule?").

## Cross-tool comparison

| | Claude Code | Cursor |
|---|---|---|
| Native multi-agent primitive | Yes — `Task`/`Teammate`, task list with dependencies, inboxes | No — closest native feature is parallel worktree execution |
| Pipeline dependency tracking | Built-in (`TaskUpdate({ addBlockedBy })`, auto-unblock) | Manual, via a hand-maintained state file (`workflow_state.md`) |
| Peer-to-peer agent messaging | Yes (inbox `write`/`broadcast`) | No — requires an external message bus (webhooks + automation platform) |
| Fully automated (no human relay) chaining | Native | Requires Background Agents API + n8n/Make/Zapier |
| Catalog gap vs. this research | `ai-agents` category already has `team-agent-orchestration`, `team`, `team-builder`, `claude-devfleet` covering this primitive — see [proposed-standard.md](proposed-standard.md) for whether these are surfaced well enough | No Cursor-specific chaining skill exists in the catalog at all |
