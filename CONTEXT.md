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
The curated tracker (`config/skills/*.yaml`, `config/rules/*.yaml` — one file per category) of the best skills/rules per category, each with an `installed` field (`true` / `false`) recording the desired install state that `/catalog sync` enforces against `~/.claude/`. `installed: true` = sync should keep it present; `installed: false` = sync should leave it out. Rows use `source` (repo-relative), `path` (`~/.claude`-relative identity), and optional `description` (short human blurb). There is no separate full-catalog layer anymore — "catalog" and "top picks" refer to the same tracker files. Every known upstream skill/rule regardless of curation is only reachable via the "Workspace Source Projects" tables in `config/skills/INDEX.md` / `config/rules/INDEX.md`, not as a maintained listing.

**Custom Package** (`customRepos/`):
A locally authored, self-contained unit that ships several skills together with its own always-on `CLAUDE.md` and its own `tooling/` (hooks, pre-commit). Distinct from `custom/skills/`, which holds individual skills with no rules or tooling of their own, and from `repos/`, which holds *external* clones (gitignored). A package is git-tracked in this repo; its skills are catalog-installed individually, while its `CLAUDE.md` stays in the package and is never installed to `~/.claude/rules/`.
_Avoid_: Repo (implies an external clone with a remote), Skill (a package contains several)

**Memory Store** (`.outopencode/plugins/remember/store.js`):
The directory of memory files a project accumulates (`now.md`, `today-<date>.md`, `recent.md`, `archive.md`, plus `identity.md` / `core-memories.md`), together with the rules for changing them. The store — not its callers — decides what a model's reply is allowed to do to it; the one rule it enforces unconditionally is that a commit never replaces memory with nothing.
_Avoid_: Memory dir (names the storage, not the rules), Cache (implies disposable — the archive has no other copy)

**Rotation chain**:
The one-way path a memory takes through the store: a session summary is appended to `now.md`, NDC compression folds `now.md` into `today-<date>.md`, consolidation compresses past-day staging files into `recent.md`, and entries older than three days rotate from `recent.md` into `archive.md`. Nothing rotates out of `archive.md`, which makes it the terminus and the only file with no upstream copy to rebuild it from.
_Avoid_: Pipeline (implies steps run as one pass; these are three independently paced passes), Compaction (names one step, not the chain)

**Staging file** (`today-<date>.md`):
A past-day file holding raw entries not yet consolidated into `recent.md`. Renamed to `today-<date>.done.md` once — and only once — a consolidation commits, since until then it is the only source that could rebuild what a bad commit would destroy.
_Avoid_: Temp file (it is durable and load-bearing until consumed)

**Cross-cutting tracker**:
A picks file (e.g. `config/skills/agent-orchestration.yaml`) that pulls candidates from multiple categories around a shared theme, rather than being scoped to one category. Note: a tracker scoped by *source repo* (as the former `matt-pocock` tracker was) is NOT cross-cutting — those were folded into their functional categories, keeping `source` on each row.
_Avoid_: Category (a cross-cutting tracker is explicitly not a category)
