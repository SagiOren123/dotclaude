# dotclaude

Personal Claude Code workspace: a curated catalog of skills, rules, and custom configuration, plus dated research into how that configuration should evolve.

## Language

**Skill Chaining / Orchestration**:
Composing multiple discrete skills or subagents into a pipeline where one step's output feeds the next, replacing a sequence of manual invocations with one.
_Avoid_: Automation (too broad — covers triggered automation too, see below), multi-agent (describes the mechanism, not the outcome)

**Triggered/Background Automation**:
Hooks, cron jobs, or `/loop`-style tasks that fire on an external event and run with no human kicking off each step. Distinct from Skill Chaining/Orchestration: it can be a single skill run unattended, with no pipeline of steps.
_Avoid_: Automation (ambiguous alone — always qualify as "triggered" or specify the mechanism)

**Self-Improvement**:
The agent system (skills, rules, memory, or config) changing its own future behavior based on past experience, so a later session benefits without the human re-specifying anything. Requires a persistent artifact written back for a future session to read — not just adapting within the current session.
_Avoid_: Learning (too informal), Memory (describes the storage, not the behavior change)

**Top Picks / Catalog**:
The curated YAML trackers in [`config/skills/`](config/skills/) and [`config/rules/`](config/rules/) (one file per category). Each row carries `source`, `path`, optional `description`, and an `installed` field; what sync does with `installed` is defined once in [`custom/skills/catalog/SKILL.md`](custom/skills/catalog/SKILL.md). "Catalog" and "top picks" name the same trackers — there is no separate full-catalog layer. Upstream inventory beyond the picks lives only in the "Workspace Source Projects" tables in [`config/skills/INDEX.md`](config/skills/INDEX.md) / [`config/rules/INDEX.md`](config/rules/INDEX.md).

**Custom Package** (`customRepos/`):
A locally authored, self-contained unit that ships several skills together with its own always-on `CLAUDE.md`, and optionally its own `tooling/` (hooks, pre-commit). Distinct from `custom/skills/`, which holds individual skills with no rules or tooling of their own, and from `repos/`, which holds *external* clones (gitignored). A package is git-tracked in this repo; its skills are catalog-installed individually, while its `CLAUDE.md` stays in the package and is never installed to `~/.claude/rules/`.
_Avoid_: Repo (implies an external clone with a remote), Skill (a package contains several)

**Cross-cutting tracker**:
A picks file (e.g. `config/skills/agent-orchestration.yaml`) that pulls candidates from multiple categories around a shared theme, rather than being scoped to one category. Note: a tracker scoped by *source repo* (as the former `matt-pocock` tracker was) is NOT cross-cutting — those were folded into their functional categories, keeping `source` on each row.
_Avoid_: Category (a cross-cutting tracker is explicitly not a category)
