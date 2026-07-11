# How to use .outopencode

Practical usage once the package is installed (`~/.config/opencode/`, via `setup.sh`/`setup.ps1` — see [README.md](README.md) for install and the full inventory).

## Domain agents (subagents): `@mention` them

`react`, `style`, `java`, `spring`, `k8s` are **subagents** — bounded specialists for a single, one-shot task. Invoke one by `@mention`ing it directly, or let a primary agent delegate to it. It spins up a child session, does the task, and reports back; it doesn't hold a running conversation.

Reach for a subagent when the task is scoped to one stack: "`@style` fix the card grid overflow below 768px," "`@spring` add pagination to the orders endpoint." If the task spans more than one stack, see **Swarm** below instead of `@mention`-ing agents one at a time.

## Primary agents: `Tab` into them

`review++` and `plan++` are **primary agents** — full modes you `Tab` into, the same way you'd `Tab` into opencode's built-in `build`/`plan`. Once in one, have as long a conversation as you want; both keep `edit: deny` (no accidental code changes just from being active).

- `Tab` into `plan++` **before** writing code for anything non-trivial — it plans, it doesn't implement.
- `Tab` into `review++` **immediately after** writing or modifying code, or before opening a PR.

## Skills: `/skill-name` or automatic

Skills live in `skills/<name>/SKILL.md`. Some are user-invoked only (you type `/name`); most in this package are model-invoked too (opencode reaches for them automatically when a task fits, based on the skill's `description`). If you're not sure whether one fired, just type its name explicitly.

| Skill | Reach for it when |
|---|---|
| `swarm` | A task splits into independent lanes across more than one domain agent — dispatch them in parallel instead of one at a time. |
| `grill-with-docs` | Stress-testing a plan or design before building it. |
| `prototype` | Sanity-checking a state model or UI direction with throwaway code. |
| `refactoring-pass` | A structural cleanup pass, separate from a feature or bug fix. |
| `to-spec` / `to-tickets` | Turning a discussion into a spec, then a spec into tickets. |
| `writing-great-skills` | Authoring or reviewing a skill's own `SKILL.md`. |
| `verify` | Confirming a change actually works before calling it done. |
| `wayfinder` | Orienting in an unfamiliar part of a codebase. |
| `vite-patterns` | Vite-specific build/config questions. |
| `create-subagent` | Adding a whole new domain agent (another language, framework, or infra area) to this package. |
| `teach` | You want something explained (`quick` mode) or want to actually learn a topic across sessions (`deep` mode). |
| `write-docs` | This README or this file has drifted from what's actually installed, or you just added an agent/skill. |

## Going deeper into a rule

Every domain agent's prompt is short on purpose — non-negotiables only. When you need the reasoning, the edge cases, or a longer example behind a rule, the agent is instructed to `Read` the matching file under `references/<name>/` (e.g. `references/style/layout.md`, `references/k8s/networking.md`). You can also read these directly yourself; they're plain markdown, not agent-only.

## Checklists and anti-patterns

Each domain's `references/<name>/` directory also has two consolidated files spanning every topic in that domain:

- `checklist.md` — a run-before-done checkbox list. The agent is instructed to run it before calling stack-specific work finished; you can run it yourself too, mid-review.
- `anti-patterns.md` — worked wrong-code-vs-right-code pairs for that stack's most common mistakes, with the "why it breaks" reasoning. Useful when something looks off but you can't immediately name the rule it's violating.

## Global rules

`AGENTS.md` loads on every session regardless of which agent or mode is active — it's the framework-agnostic baseline (simplicity, surgical changes, error handling, testing, git workflow). Domain-specific rules live in each agent's own file instead, not here.
