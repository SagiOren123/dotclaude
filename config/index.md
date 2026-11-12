# Installed

Everything in `config/` is installed: `./sync.sh` symlinks it into `~/.claude/`. A file's presence here is what installs it; this index records what each item is and where it came from. To uninstall, move the item (or a whole package folder) to the same path under `archive/` and re-run `./sync.sh`.

Source `own` = written or kept here. A `repos/` source is a vendored copy of that upstream at that commit; refresh by copying from the clone in `repos/` (see `REPOS.md`). Upstream licenses: `LICENSES/`.

- [Installed](#installed)
  - [Skills](#skills)
    - [Planning \& Specs](#planning--specs)
    - [Engineering Workflow](#engineering-workflow)
    - [Code Quality \& Review](#code-quality--review)
    - [Content \& Writing](#content--writing)
    - [Productivity](#productivity)
    - [Python Engineering](#python-engineering)
    - [Rust Engineering](#rust-engineering)
    - [Shell / CLI Engineering](#shell--cli-engineering)
    - [TypeScript Engineering](#typescript-engineering)
  - [Rules](#rules)
  - [Agents](#agents)
  - [Hooks](#hooks)
  - [Plugins](#plugins)
  - [Scripts](#scripts)
  - [External tools (not managed by sync.sh)](#external-tools-not-managed-by-syncsh)

## Skills

### Planning & Specs

| Name | Type | Path | Source | Description |
|---|---|---|---|---|
| deepen | skill | [`skills/deepen`](skills/deepen) | own (from [pstack](https://github.com/cursor/plugins/tree/main/pstack) `skills/sharpen` @ de8ee15) | Make a task deeper, not bigger, then rewrite the prompt to ask for that |
| grill-me | skill | [`skills/grill-me`](skills/grill-me) | [skills](https://github.com/mattpocock/skills) `skills/productivity/grill-me` @ d81f3a1 | A relentless interview to sharpen a plan or design. |
| grill-with-docs | skill | [`skills/grill-with-docs`](skills/grill-with-docs) | [skills](https://github.com/mattpocock/skills) `skills/engineering/grill-with-docs` @ d81f3a1 | A relentless interview to sharpen a plan or design, which also creates docs (ADR's and glossary) as we go. |
| grilling | skill | [`skills/grilling`](skills/grilling) | own (from [skills](https://github.com/mattpocock/skills) `skills/productivity/grilling` @ 5863806) | Grill the user relentlessly about a plan, decision, or idea. |
| measure-design | skill | [`skills/measure-design`](skills/measure-design) | own | Fix claim, metric, baseline, win threshold and stop rule before a trial runs |
| prototype | skill | [`skills/prototype`](skills/prototype) | own (from [skills](https://github.com/mattpocock/skills) `skills/engineering/prototype` @ d81f3a1) | Build a throwaway prototype to answer a design question. |
| to-questionnaire | skill | [`skills/to-questionnaire`](skills/to-questionnaire) | [skills](https://github.com/mattpocock/skills) `skills/productivity/to-questionnaire` @ d81f3a1 | Turn a decision you cannot fully answer into a questionnaire for someone else to fill in. |
| to-spec | skill | [`skills/to-spec`](skills/to-spec) | own (from [skills](https://github.com/mattpocock/skills) `skills/engineering/to-spec` @ d81f3a1) | Turn the current conversation into a spec on the issue tracker |
| to-tickets | skill | [`skills/to-tickets`](skills/to-tickets) | [skills](https://github.com/mattpocock/skills) `skills/engineering/to-tickets` @ 49dd158 | Break a plan into tracer-bullet tickets with declared blocking edges |
| wayfinder | skill | [`skills/wayfinder`](skills/wayfinder) | [skills](https://github.com/mattpocock/skills) `skills/engineering/wayfinder` @ a496f55 | Map oversized work as decision tickets and resolve them one at a time |

### Engineering Workflow

| Name | Type | Path | Source | Description |
|---|---|---|---|---|
| codebase-design | skill | [`skills/codebase-design`](skills/codebase-design) | own (from [skills](https://github.com/mattpocock/skills) `skills/engineering/codebase-design` @ a496f55) | Shared vocabulary for designing deep modules. |
| contract-first | skill | [`skills/contract-first`](skills/contract-first) | own | Written contract before the body; a hard-to-write contract stops the design |
| diagnosing-bugs | skill | [`skills/diagnosing-bugs`](skills/diagnosing-bugs) | own (from [skills](https://github.com/mattpocock/skills) `skills/engineering/diagnosing-bugs` @ 49dd158) | Diagnosis loop for hard bugs and performance regressions. |
| domain-modeling | skill | [`skills/domain-modeling`](skills/domain-modeling) | [skills](https://github.com/mattpocock/skills) `skills/engineering/domain-modeling` @ d81f3a1 | Build and sharpen a project's domain model. |
| if-i-could-start-over | skill | [`skills/if-i-could-start-over`](skills/if-i-could-start-over) | own | Greenfield-hindsight triage — sort a codebase into Keep, Discard, Simplify, Do-differently, then re-evaluate against an unanchored second read |
| implement | skill | [`skills/implement`](skills/implement) | [skills](https://github.com/mattpocock/skills) `skills/engineering/implement` @ 49dd158 | Implement a piece of work based on a spec or set of tickets. |
| improve-codebase-architecture | skill | [`skills/improve-codebase-architecture`](skills/improve-codebase-architecture) | own | Scan for deepening opportunities, report as Markdown (HTML when asked), then grill the one you pick |
| research | skill | [`skills/research`](skills/research) | own (from [skills](https://github.com/mattpocock/skills) `skills/engineering/research` @ 5863806) | Investigate a question against high-trust primary sources and capture the findings as a Markdown file in the repo. |
| tdd | skill | [`skills/tdd`](skills/tdd) | own (from [skills](https://github.com/mattpocock/skills) `skills/engineering/tdd` @ 49dd158) | The red-green-refactor loop, and what makes a test worth keeping |
| testing | skill | [`skills/testing`](skills/testing) | own | Language-neutral test rules: acceptance first, seen red, precise asserts, test-smell review |
| verify | skill | [`skills/verify`](skills/verify) | own (from [oh-my-claudecode](https://github.com/Yeachan-Heo/oh-my-claudecode) `skills/verify` @ dc7ba1da4) | Verify that a change really works before you claim completion. |
| writing-amazing-skills | skill | [`skills/writing-amazing-skills`](skills/writing-amazing-skills) | own | Write and edit skills that keep the decisions with you — the stance and the write/review steps; craft is `writing-for-agents` |
| writing-for-agents | skill | [`skills/writing-for-agents`](skills/writing-for-agents) | [skills](https://github.com/mattpocock/skills) `skills/productivity/writing-for-agents` @ d81f3a1 | Reference for writing documents agents consume — skills, AGENTS.md, CLAUDE.md — so the process stays predictable. |

### Code Quality & Review

| Name | Type | Path | Source | Description |
|---|---|---|---|---|
| clean-code | skill | [`skills/clean-code`](skills/clean-code) | own | Critical Uncle Bob — SOLID/boundaries/smells without cargo-cult |
| correct | skill | [`skills/correct`](skills/correct) | own (from [pstack](https://github.com/cursor/plugins/tree/main/pstack) `skills/correct` @ de8ee15) | Make repeated agent mistakes impossible: architecture, then types or a check, then a test, then a rule |
| decision-review | skill | [`skills/decision-review`](skills/decision-review) | own | Diff review: hunt breaking inputs and judge each decision as holds or patch |
| legacy-code-changes | skill | [`skills/legacy-code-changes`](skills/legacy-code-changes) | own (from [agent-rules-books](https://github.com/ciembor/agent-rules-books) `working-effectively-with-legacy-code` @ 893a88a) | Feathers-style legacy changes — characterization tests and seams before redesign |
| make-pr-easy-to-review | skill | [`skills/make-pr-easy-to-review`](skills/make-pr-easy-to-review) | [cursor-team-kit](https://github.com/cursor/plugins/tree/main/cursor-team-kit) `skills/make-pr-easy-to-review` @ c47b128 | Prepare PRs for review: clean noisy history, improve the description, add reviewer guidance, no behavior change |
| refactoring-pass | skill | [`skills/refactoring-pass`](skills/refactoring-pass) | own (from [agent-rules-books](https://github.com/ciembor/agent-rules-books) `refactoring` @ 893a88a) | Fowler-style refactoring — small-step, behavior-preserving |
| static-performance | skill | [`skills/static-performance`](skills/static-performance) | own | Static hot-path cost with evidence, scaling, and a cheaper form |
| thermo-nuclear-code-quality-review | skill | [`skills/thermo-nuclear-code-quality-review`](skills/thermo-nuclear-code-quality-review) | own (from [cursor-team-kit](https://github.com/cursor/plugins/tree/main/cursor-team-kit) `skills/thermo-nuclear-code-quality-review` @ c47b128) | Extremely strict maintainability review: abstraction quality, giant files, spaghetti-condition growth |

### Content & Writing

| Name | Type | Path | Source | Description |
|---|---|---|---|---|
| sharpen | skill | [`skills/sharpen`](skills/sharpen) | own | Wording-only pass on agent-facing text: hunt, stop for go, edit, blind meaning-shift check, self-proposed hunt-list fixes |
| humanizer | skill | [`skills/humanizer`](skills/humanizer) | own (from [humanizer](https://github.com/blader/humanizer) `.` @ b48c832, keeping the no-invention rule 4.0.0 dropped) | Rewrite AI-sounding prose (PRs, READMEs, docs) to remove AI tells without changing what it says |
| technical-writing | skill | [`skills/technical-writing`](skills/technical-writing) | own (from [pstack](https://github.com/cursor/plugins/tree/main/pstack) `skills/technical-writing` @ de8ee15) | Docs standard: Diátaxis mode, Google developer style, STE instructions, Global English |
| wait-what | skill | [`skills/wait-what`](skills/wait-what) | [skills](https://github.com/mattpocock/skills) `skills/productivity/wait-what` @ d81f3a1 | Stop and re-pitch the last message when it did not land — Simplified Technical English plus repo ubiquitous language. |

### Productivity

| Name | Type | Path | Source | Description |
|---|---|---|---|---|
| handoff | skill | [`skills/handoff`](skills/handoff) | [skills](https://github.com/mattpocock/skills) `skills/productivity/handoff` @ a496f55 | Compact the current conversation into a handoff document for another agent to pick up. |
| retro | skill | [`skills/retro`](skills/retro) | own | Weekly review of repeated failures, repeated commands and user corrections mined from past transcripts (`scripts/feedback-mine`; skill runs and mentions: `scripts/skill-activations`); each decision (script / rule / lint / hook / dismiss) goes in `feedback/LEDGER.md`. Design: assay `research/2026-10-04-mistake-log/` |
| session-retro | skill | [`skills/session-retro`](skills/session-retro) | own (from [skills](https://github.com/mattpocock/skills) `skills/engineering/retro` @ 4588b32) | Retrospective on one coding session: suggests environment fixes (navigation, checks, standards, tool economy). Renamed from `retro` to avoid clashing with the own `retro` |
| save-session | skill | [`skills/save-session`](skills/save-session) | own | Write a session summary + full conversation log to the Obsidian vault. |
| cursor-rules-sync | skill | [`skills/cursor-rules-sync`](skills/cursor-rules-sync) | own | Copy `~/.claude/rules` into a project's `.cursor/rules/*.mdc` as alwaysApply rules. |
| teach | skill | [`skills/teach`](skills/teach) | [skills](https://github.com/mattpocock/skills) `skills/productivity/teach` @ 49dd158 | Teach the user a new skill or concept, within this workspace. |

### Python Engineering

| Name | Type | Path | Source | Description |
|---|---|---|---|---|
| py-rules | skill | [`skills/py-rules`](skills/py-rules) | own | Non-negotiables for any Python code: typing, dataclass/pydantic models, idioms, pytest and assert_type, uv/ruff/mypy/pyrefly and pyproject.toml, and PEP/stdlib lookups. Load before writing, changing, fixing, or reviewing it, including a snippet in a chat answer. |

### Rust Engineering

| Name | Type | Path | Source | Description |
|---|---|---|---|---|
| rust-rules | skill | [`skills/rust-rules`](skills/rust-rules) | own | Non-negotiables for any Rust code: edition 2024, Cargo.toml lints, errors, types, tests, unsafe and FFI, CLI binaries, and performance work (slow code, memory use, hot paths, profiling, type size, allocations, binary size). Load before writing, changing, fixing, reviewing, or optimizing it, including a snippet in a chat answer. |

### Shell / CLI Engineering

| Name | Type | Path | Source | Description |
|---|---|---|---|---|
| shell-rules | skill | [`skills/shell-rules`](skills/shell-rules) | own | Non-negotiables for any shell script or CLI tool, its tests, man page, or README. Load before writing, changing, fixing, or reviewing one, including a snippet in a chat answer. |

### TypeScript Engineering

| Name | Type | Path | Source | Description |
|---|---|---|---|---|
| ts-rules | skill | [`skills/ts-rules`](skills/ts-rules) | own | Non-negotiables for any TypeScript code: types and unions, generics and derived types, satisfies/as/annotations, tsconfig, Oxlint, Vitest and expectTypeOf, and Handbook/TSConfig lookups. Load before writing, changing, fixing, or reviewing it, including a snippet in a chat answer. |

## Rules

| Name | Type | Path | Source | Description |
|---|---|---|---|---|
| code-comments.md | rule | [`rules/code-comments.md`](rules/code-comments.md) | own (from [anti-slop](https://github.com/miqdadbadjuber/anti-slop) `skills/antislop-code` @ 388cbe3) | What a code comment may say and how long; cut restatement, narration, banners |
| delegation.md | rule | [`rules/delegation.md`](rules/delegation.md) | own | Subagent brief, readback before launch, fixed hand-back result, check before relaying |
| engineering-discipline.md | rule | [`rules/engineering-discipline.md`](rules/engineering-discipline.md) | own | Think before coding, minimum code, surgical changes, verifiable goals, validate at boundaries |
| failure-evidence.md | rule | [`rules/failure-evidence.md`](rules/failure-evidence.md) | own | Evidence contract after tool failure — no false success |
| git-workflow.md | rule | [`rules/git-workflow.md`](rules/git-workflow.md) | own (from [cbea.ms/git-commit](https://cbea.ms/git-commit/) and the kernel's [submitting-patches](https://docs.kernel.org/process/submitting-patches.html)) | Work on the current branch, commit message format, and the PR workflow |
| information-report.md | rule | [`rules/information-report.md`](rules/information-report.md) | own | Be extremely concise in chat replies; excludes code and commit messages |
| single-source-of-truth.md | rule | [`rules/single-source-of-truth.md`](rules/single-source-of-truth.md) | own | One meaning, one place — edit the canonical source; treat restatements as caches |

## Agents

| Name | Type | Path | Source | Description |
|---|---|---|---|---|
| minimalist | agent | [`agents/minimalist.md`](agents/minimalist.md) | own | Sufficiency — enough for the goal; minimal arch that still works; reports only (not waste cleanup) |
| onboarding-audit | agent | [`agents/onboarding-audit.md`](agents/onboarding-audit.md) | own | Cold-start audit: build, test and run a repo from its own docs, report each blocker |
| sniff-detective | agent | [`agents/sniff-detective.md`](agents/sniff-detective.md) | own | Waste hunt — existing dead code/ceremony/mistakes; reports only (not sufficiency redesign) |

## Hooks

| Name | Type | Path | Source | Description |
|---|---|---|---|---|
| feedback-surface.sh | hook | [`hooks/feedback-surface.sh`](hooks/feedback-surface.sh) | own | SessionStart hook: prints at most 5 lines when `/retro` candidates are open (nothing otherwise) and refreshes `~/.claude/logs/feedback-candidates.md` in the background, at most every 6 h |
| skill-telemetry.sh | hook | [`hooks/skill-telemetry.sh`](hooks/skill-telemetry.sh) | own | PostToolUse hook appending one JSONL row per Skill invocation, to measure which skills actually fire |

## Plugins

| Name | Type | Path | Source | Description |
|---|---|---|---|---|
| bash-lsp | plugin | [`plugins/bash-lsp`](plugins/bash-lsp) | own | Bash language server (bash-language-server) |
| prompt | plugin | [`plugins/prompt`](plugins/prompt) | own | Prompt library, run as /prompt:<name> [input] |
| pyrefly-lsp | plugin | [`plugins/pyrefly-lsp`](plugins/pyrefly-lsp) | own | Python language server (pyrefly) |

## Scripts

Linked to `~/.claude/bin/`. Catalog: [`home/bin/index.md`](home/bin/index.md).

## External tools (not managed by sync.sh)

Installed with each project's own setup guide; `sync.sh` never touches them. Update them the same way.

| Name | What's on this machine | Repo | Notes |
|---|---|---|---|
| codegraph | CLI `~/.local/bin/codegraph`, MCP server, `UserPromptSubmit` hook (`codegraph prompt-hook`) | [colbymchenry/codegraph](https://github.com/colbymchenry/codegraph) | Disabled: MCP via `/mcp disable`, hook removed |
| graphify | CLI `~/.local/bin/graphify`, skill `~/.claude/skills/graphify` | [Graphify-Labs/graphify](https://github.com/Graphify-Labs/graphify) | Clone in `repos/graphify`; skill off via `skillOverrides` |
| archify | skill `~/.claude/skills/archify` | [tt-a1i/archify](https://github.com/tt-a1i/archify) | Clone in `repos/archify` |
| synced | `~/.claude/skills/synced/` | — | Written by Claude Code itself: your claude.ai account skills (`anthropic-skills:*` — docs, docx, canvas-design, learn, …). Leave alone |
