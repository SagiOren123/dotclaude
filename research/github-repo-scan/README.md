# GitHub scan — 2026-09-25

A fresh, full re-run of the 09-17 scan. It covers all of `shokolit123`'s 202 stars and sweeps
three themes: AI and Claude tooling, terminal and CLI, and design, diagrams and docs. Every result is
cross-referenced against the dotclaude catalog.

**4,272 unique repos swept, 202 stars categorized, 119 of them hit by the sweep, 19 head-to-heads, 7 things to act on.**

## Summary

The stars sort into **11 categories and 34 subcategories**. Just over half (105) are AI-agent
tooling; the rest are terminal, Linux ricing, platform utilities and learning material. See
[`already-starred.md`](already-starred.md).

The finding hasn't changed since 09-17, only sharpened: **you star the areas where you
have gaps, then install nothing there.** You star eight memory tools and install none. You
run two code-graph tools, star five more code-intelligence tools, and still have no semantic search. You clone 21 repos
into the catalog and scan none of them. Meanwhile none of the five 09-17 recommendations has
reached `config/`.

Two findings are new this run. `kepano/obsidian-skills`, from Obsidian's CEO, overlaps your hand-written
Obsidian format skills. And three things you've already curated were simply never switched on: your own
`ssot-guard` hook, and the `context7` and `github` plugins.

## The lists

| File | What it is |
|---|---|
| [`TOOLS.md`](TOOLS.md) | **Software, head to head.** 19 areas you already run, each with its competitors and a verdict; then terminal/CLI and design/docs tables; then the final verdict. |
| [`collections.md`](collections.md) | Skill packs, rule sets, templates, lists and specs, each mapped to the tracker or customRepo it would feed. |
| [`already-starred.md`](already-starred.md) | **All 202 stars, categorized**, with ★, description, and whether each is new since 09-17. |

## Method

**Stars.** The API path for starred repos is blocked in this sandbox (403). The stars tab was read with
cursor pagination instead: 7 pages, **202**, matching the profile counter. There are 24 new since 09-17 and
none removed. The 83 stars below the sweep's floor were looked up with `repo:` queries so every star has metadata.

**Pass 1** — repository search `stars:>1`, sorted by stars, 10 pages × 100. That's the top **1,000**
repos on GitHub, floor ≈33.7k★.

**Pass 2** — one query per topic at `stars:>=2000`, each checked for its total first. None
hit the 1,000-result cap (the largest, `llm`, returned 841), so each was paged to exhaustion.

| Theme | Topics |
|---|---|
| AI / Claude | `claude-code` `claude` `claude-code-skills` `agent-skills` `coding-agent` `ai-coding` `anthropic` `cursor` `mcp` `mcp-server` `model-context-protocol` `ai-agents` `agentic-ai` `agent-orchestration` `context-engineering` `prompt-engineering` `llm` `rag` `vibe-coding`, plus `"claude code" in:name,description` |
| Terminal & CLI | `terminal` `cli` `shell` `zsh` `terminal-emulator` `neovim` `command-line` `dotfiles` `tui` |
| Design, diagrams & docs | `design-system` `ui-components` `diagrams` `mermaid` `whiteboard` `documentation` `knowledge-base` `markdown` `pdf` `note-taking` |

**Reconciliation.** For all 39 queries, the merged set holds exactly the query's reported total
of repos carrying that topic at ≥2,000★. One inline page, for `cursor` page 2 with 3 rows, was added by hand.
Three queries first came up one short. The cause was the merge keeping only the last-seen topic list for
each repo. Taking the union of topics across all sightings fixed it.

**Reading.** All 4,153 unstarred rows were read one per line, grouped by pass, without keyword filtering.

Raw data is in [`data/`](data/):
- `repos.tsv`: all 4,272 rows, with `starred`, `pass`, `created` and `archived` columns so the next run can diff.
- `starred.txt`
- `overlap.tsv`: the 119 stars the sweep hit.
- `stars-taxonomy.tsv`: category and subcategory for all 202 stars.

## The profile the picks were scored against

Built from the 202 stars plus the hand-written parts of this repo, and confirmed before any pick was made:

1. **Claude Code skills and catalog curation.** 35 stars, plus `catalog`, `writing-amazing-skills`, this scan skill and the `skill-telemetry` hook.
2. **Context, memory and code intelligence.** 24 stars, 7 of them new; codegraph and graphify routing in `custom/CLAUDE.md`.
3. **Harness governance and guard hooks.** govctl, no-vibes, llm-dark-patterns, and a new four-repo Jev cluster.
4. **Engineering discipline.** `refactoring-pass`, `legacy-code-changes`, `cold-warm-review`, `sniff-detective`, and the `engineering-discipline` and `single-source-of-truth` rules.
5. **Writing and anti-slop.** `sharpening-wording`, `receipts`, `information-report`; humanizer, no-ai-slop, caveman.
6. **Terminal and CLI/TUI.** 18 stars, plus `customRepos/cli-engineering`.
7. **Diagrams and Obsidian-style knowledge.** `mermaid-diagrams` and the `obsidian` skills; excalidraw, tldraw, archify.
8. **Frontend, TS and design.** The `ts`, `react` and `css` customRepos; taste-skill and design-md.

Linux ricing (19 stars) and Windows/Android utilities (16) are categorized but not compared: this run's comparison was scoped to the dotclaude catalog.

## What changed since 09-17

- **Stars: 178 → 202.** The 24 new ones cluster in memory and retrieval (mem0, PageIndex, semantica,
  codebase-memory-mcp, two second-brain repos), a **Jev** cluster (laya, JevHarness, awesome-jev,
  fast-jev-compaction), and harness governance (no-vibes, llm-dark-patterns, envharness, google/ax).
- **Sweep: 2,555 → 4,272 rows.** 1,730 rows are new, mostly from the two new themes.
  177 of the new rows fall in the AI themes. That's churn in the 2k★ band rather than a wave of new
  projects: only 11 of them were created after August 1.
- **Two named repos were archived:** `steipete/agent-rules` (an 09-17 runner-up) and `gsd-build/get-shit-done`.
- **The 09-17 recommendations:** none of the five is in `config/` yet. `ruler`, semantic search and
  the GitHub MCP carry over unchanged; the skill scanner now has a clear candidate (`NVIDIA/SkillSpector`).

## Final verdict

Act on seven things, in order of cost. The reasoning for each is in [`TOOLS.md`](TOOLS.md#final-verdict).

1. **Star the nine repos you already clone.**
2. **Switch on what you already curated:** install `ssot-guard`, and flip `context7` and `github` to `installed: true`.
3. **Add `NVIDIA/SkillSpector`** ahead of `catalog sync`.
4. **Add `claude-context`** for semantic code search, and stop starring graph tools.
5. **Diff your Obsidian skills against `kepano/obsidian-skills`.**
6. **Install one memory tool (`claude-mem`) and one input compressor (`rtk`)**, and stop starring more in either area.
7. **Add `destructive_command_guard`** before relying on `autopilot` or `autonomous-loops`.

**What this doesn't cover.** Linux ricing and platform utilities were categorized, not compared.
Themes outside the three passes (backend, devops, security, Go/Java/K8s) were only seen through
the top-1,000 pass. Those customRepos got collection pointers, not tool head-to-heads.

**What to trust.** The head-to-heads, because both halves can be checked. Star counts, much
less: in the agent band they run far out of line with age and scope. **Nothing here was installed or run.**

**Reproducing it.** Use the `github-top-starred-repos-scan` skill
([`custom/skills/github-top-starred-repos-scan`](../../custom/skills/github-top-starred-repos-scan/SKILL.md)),
then diff against [`data/repos.tsv`](data/repos.tsv).
