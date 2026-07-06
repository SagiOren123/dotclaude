# Self-Improvement

The agent system (skills, rules, memory, config) changes its own future behavior based on past experience, so a later session benefits without the human re-specifying anything. See [README.md](README.md) for the full definition.

Sources: [11]-[21] in [sources.md](sources.md).

## Claude Code

### Built-in: CLAUDE.md vs. auto memory

Per the [official docs](https://code.claude.com/docs/en/memory) (source 11), Claude Code ships two complementary memory systems, loaded into every session:

| | CLAUDE.md files | Auto memory |
|---|---|---|
| Who writes it | You | Claude |
| Contains | Instructions and rules | Learnings and patterns |
| Scope | Project, user, or org | Per repository, shared across worktrees |
| Loaded into context | Every session, full file | Every session, first 200 lines / 25KB |

**Auto memory is the native, built-in version of "self-improvement" as defined for this research** — it is literally "notes Claude writes itself based on your corrections and preferences," with no user setup required. This is the exact mechanism producing the `.remember/` files referenced in this session's own system context (`now.md`, `today-*.md`, `recent.md`, `archive.md`, `core-memories.md`).

Other primary-source mechanics worth knowing:

- **`.claude/rules/`** — for larger projects, split instructions into topic files; rules can be scoped to file paths via `paths:` frontmatter so they only load into context when relevant, reducing the "stale rule left in context forever" failure mode.
- **User-level rules** (`~/.claude/rules/`) load before project rules — this repo's whole `rules/ecc/` tree is exactly this mechanism.
- **`/init`** can regenerate/refine CLAUDE.md automatically by having Claude explore the codebase and propose additions — a lightweight, on-demand self-improvement trigger rather than a continuous loop.
- Anthropic's own guidance on *when* to add to CLAUDE.md doubles as a trigger definition for self-improvement in general: "Claude makes the same mistake a second time," "you type the same correction into chat that you typed last session." Any self-improvement mechanism (catalog skill or otherwise) should fire on the same signal — repeated correction, not first occurrence.

### The gap: no autonomous skill creation, by design choice

[GitHub issue #57830](https://github.com/anthropics/claude-code/issues/57830) (source 12, closed as not planned) asked for exactly the more ambitious version: after a complex task, automatically extract the approach into a reusable skill; have skills self-improve when a better approach is found; build a persistent cross-session "user model." Modeled explicitly on Hermes Agent's 4-layer memory (episodic + procedural + user-model + always-on context). Anthropic closed it as not-planned (stale, not an explicit rejection of the idea) — auto memory covers the "remember preferences/corrections" layer, but **autonomous skill creation from experience is not a built-in feature**, which is exactly why community-built skills for it exist and are worth cataloging: `learner` ("extract a learned skill from the current conversation" — oh-my-claudecode), `self-improve` (evolutionary code improvement with tournament selection), `continuous-learning-v2`, `agentic-os` (persistent multi-agent OS with file-based memory) — all currently sitting un-promoted in this catalog's `ai-agents` category.

### Community pattern: `Learnings.md`

[Source 13](https://www.mindstudio.ai/blog/self-learning-claude-code-skill-learnings-md) documents a manual-but-effective pattern that predates/complements auto memory — useful because it's fully inspectable and works with any model, not just Claude:

- A `Learnings.md` file per **skill** (not per project) with four sections: What Has Worked, What Has Failed, Patterns and Preferences, Open Questions.
- CLAUDE.md instructs: read `Learnings.md` in full before starting, apply "worked" entries, avoid "failed" entries; after finishing, append an entry with `Observation` / `Action` / `Confidence (high/medium/low)`.
- **The update step must be phrased as non-optional** ("You MUST update Learnings.md... even if nothing new was discovered") — models skip optional-sounding update instructions when a task feels routine.
- **Force active reading**, not just loading into context: have Claude summarize the current Learnings.md in 3-5 bullets before starting the task. Passive context inclusion is not the same as the model actually using it.
- Concrete entries beat vague ones — "the vendor/ directory contains a forked lodash, exclude it from dependency checks" is actionable; "be careful with the database layer" is not and is "worse than nothing because it takes up space."
- Maintenance is a shared responsibility: periodic human review promotes low-confidence entries that proved correct, deletes stale ones, and re-writes vague Claude-authored entries. A 30-line file with sharp entries beats a 200-line file of stale ones.
- One file per skill — mixing scopes (e.g., Django learnings inside a Next.js skill's file) creates noise.

This is directly comparable to the picks-catalog's own `Status` column pattern (active/exploring/paused/not-installed) — both are lightweight, human-auditable, file-based state that a human periodically curates rather than a fully autonomous system.

## Cursor

Cursor has no equivalent to Claude Code's built-in auto memory. Everything here is a community convention layered on top of static `.cursorrules`/`.cursor/rules/` files — the mechanism doesn't write itself; a human (or an explicit "update memory" prompt) does.

### Memory Bank pattern

[Source 18](https://dev.to/pockit_tools/mastering-cursor-rules-the-ultimate-guide-to-cursorrules-and-memory-bank-for-10x-developer-alm) documents "Memory Bank," the closest Cursor-ecosystem analog to `Learnings.md`/auto memory — an "external brain" directory:

```
.cursor/memory/
├── projectbrief.md      # stable: vision, features, users, metrics
├── productContext.md    # business logic and requirements
├── systemPatterns.md    # architecture and design patterns
├── techContext.md       # architecture decisions (ADR-shaped: context/decision/consequences)
├── activeContext.md     # current focus, recent completions, blockers, next steps
└── progress.md          # ongoing task tracking
```

The `.cursorrules` file then encodes the read/write ritual explicitly: **"Plan and Act"** — read the Memory Bank → plan → ask if anything conflicts with documented patterns → act → update the Memory Bank. Update triggers are the same category as `Learnings.md`'s: after a new feature, an architectural change, a systemic bug fix, or as an explicit end-of-session ritual ("Update Memory Bank with today's progress").

Two properties worth noting for the standard: `techContext.md`'s "Decision / Context / Consequences" shape is structurally identical to this repo's own ADR format (see the `grill-with-docs` skill's `ADR-FORMAT.md`) — self-improvement content and architectural-decision content converge on the same shape once you require "why," not just "what." And unlike Claude Code's per-repository auto memory, Memory Bank is fully manual to populate and update — there is no native "Claude writes this without being asked" equivalent in Cursor.

### What developers actually put in persistent AI directives

[Source 17](https://arxiv.org/html/2512.18925v2), the first large-scale empirical study of Cursor rule files (401 open-source repos, MSR '26), found a five-theme taxonomy of what developers write into `.cursor` rules: **Convention, Guideline, Project [information], Example, LLM Directive** (20 detailed sub-codes). Two observations transfer directly to a catalog rubric:

- Most rule content mirrors traditional documentation (conventions, project overviews) — developers are repurposing existing documentation habits for AI consumption, not inventing something new.
- "LLM Directive" is the one category with no analog in human-facing docs — instructions that exist purely to shape model behavior (tone, verbosity, when to ask vs. act). This is the category most relevant to self-improvement: it's the part of a rules file most likely to get revised based on observed agent behavior rather than project facts.

This gives an academically-grounded reason to keep a picks-catalog rubric's "does this skill/rule get revised based on observed behavior, or is it static project documentation" question central — see [proposed-standard.md](proposed-standard.md).

## Cross-tool comparison

| | Claude Code | Cursor |
|---|---|---|
| Built-in, no-setup self-improvement | Yes — auto memory | No |
| Human-curated file-based memory pattern | `Learnings.md` (per-skill) | Memory Bank (`.cursor/memory/`, per-project) |
| Autonomous skill creation from experience | Not built-in (issue #57830 closed not-planned); exists only as community skills (`learner`, `self-improve`, `continuous-learning-v2`) | Not found in any source researched |
| Empirical grounding for what belongs in a rule/skill | — | Yes — 401-repo taxonomy (source 17) |
| Catalog gap vs. this research | Candidates already exist un-promoted in `ai-agents`; the rubric should decide which ones qualify | No Cursor-specific self-improvement skill exists in the catalog at all |
