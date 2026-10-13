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
    - [Python Engineering (package `python-engineering`)](#python-engineering-package-python-engineering)
    - [Rust Engineering (package `rust-engineering`)](#rust-engineering-package-rust-engineering)
    - [Shell / CLI Engineering (package `cli-engineering`)](#shell--cli-engineering-package-cli-engineering)
    - [TypeScript Engineering (package `ts-engineering`)](#typescript-engineering-package-ts-engineering)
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
| grill-me | skill | [`skills/grill-me`](skills/grill-me) | [skills](https://github.com/mattpocock/skills) `skills/productivity/grill-me` @ d81f3a1 | A relentless interview to sharpen a plan or design. |
| grill-with-docs | skill | [`skills/grill-with-docs`](skills/grill-with-docs) | [skills](https://github.com/mattpocock/skills) `skills/engineering/grill-with-docs` @ d81f3a1 | A relentless interview to sharpen a plan or design, which also creates docs (ADR's and glossary) as we go. |
| grilling | skill | [`skills/grilling`](skills/grilling) | own (from [skills](https://github.com/mattpocock/skills) `skills/productivity/grilling` @ d81f3a1) | Grill the user relentlessly about a plan, decision, or idea. |
| measure-design | skill | [`skills/measure-design`](skills/measure-design) | own | Fix claim, metric, baseline, win threshold and stop rule before a trial runs |
| prototype | skill | [`skills/prototype`](skills/prototype) | [skills](https://github.com/mattpocock/skills) `skills/engineering/prototype` @ d81f3a1 | Build a throwaway prototype to answer a design question. |
| to-questionnaire | skill | [`skills/to-questionnaire`](skills/to-questionnaire) | [skills](https://github.com/mattpocock/skills) `skills/productivity/to-questionnaire` @ d81f3a1 | Turn a decision you cannot fully answer into a questionnaire for someone else to fill in. |
| to-spec | skill | [`skills/to-spec`](skills/to-spec) | own (from [skills](https://github.com/mattpocock/skills) `skills/engineering/to-spec` @ d81f3a1) | Turn the current conversation into a spec on the issue tracker |
| to-tickets | skill | [`skills/to-tickets`](skills/to-tickets) | [skills](https://github.com/mattpocock/skills) `skills/engineering/to-tickets` @ d81f3a1 | Break a plan into tracer-bullet tickets with declared blocking edges |
| wayfinder | skill | [`skills/wayfinder`](skills/wayfinder) | [skills](https://github.com/mattpocock/skills) `skills/engineering/wayfinder` @ d81f3a1 | Map oversized work as decision tickets and resolve them one at a time |

### Engineering Workflow

| Name | Type | Path | Source | Description |
|---|---|---|---|---|
| codebase-design | skill | [`skills/codebase-design`](skills/codebase-design) | [skills](https://github.com/mattpocock/skills) `skills/engineering/codebase-design` @ d81f3a1 | Shared vocabulary for designing deep modules. |
| contract-first | skill | [`skills/contract-first`](skills/contract-first) | own | Written contract before the body; a hard-to-write contract stops the design |
| diagnosing-bugs | skill | [`skills/diagnosing-bugs`](skills/diagnosing-bugs) | own (from [skills](https://github.com/mattpocock/skills) `skills/engineering/diagnosing-bugs` @ d81f3a1) | Diagnosis loop for hard bugs and performance regressions. |
| domain-modeling | skill | [`skills/domain-modeling`](skills/domain-modeling) | [skills](https://github.com/mattpocock/skills) `skills/engineering/domain-modeling` @ d81f3a1 | Build and sharpen a project's domain model. |
| if-i-could-start-over | skill | [`skills/if-i-could-start-over`](skills/if-i-could-start-over) | own | Greenfield-hindsight triage — sort a codebase into Keep, Discard, Simplify, Do-differently, then re-evaluate against an unanchored second read |
| implement | skill | [`skills/implement`](skills/implement) | [skills](https://github.com/mattpocock/skills) `skills/engineering/implement` @ d81f3a1 | Implement a piece of work based on a spec or set of tickets. |
| improve-codebase-architecture | skill | [`skills/improve-codebase-architecture`](skills/improve-codebase-architecture) | own | Scan for deepening opportunities, report as HTML, then grill the one you pick |
| research | skill | [`skills/research`](skills/research) | [skills](https://github.com/mattpocock/skills) `skills/engineering/research` @ d81f3a1 | Investigate a question against high-trust primary sources and capture the findings as a Markdown file in the repo. |
| tdd | skill | [`skills/tdd`](skills/tdd) | own (from [skills](https://github.com/mattpocock/skills) `skills/engineering/tdd` @ d81f3a1) | The red-green-refactor loop, and what makes a test worth keeping |
| testing | skill | [`skills/testing`](skills/testing) | own | Language-neutral test rules: acceptance first, seen red, precise asserts, test-smell review |
| verify | skill | [`skills/verify`](skills/verify) | [oh-my-claudecode](https://github.com/Yeachan-Heo/oh-my-claudecode) `skills/verify` @ dc7ba1da4 | Verify that a change really works before you claim completion. |
| writing-amazing-skills | skill | [`skills/writing-amazing-skills`](skills/writing-amazing-skills) | own | Write and edit skills — the stance that keeps them under your control, and the craft that gives them their shape |
| writing-for-agents | skill | [`skills/writing-for-agents`](skills/writing-for-agents) | [skills](https://github.com/mattpocock/skills) `skills/productivity/writing-for-agents` @ d81f3a1 | Reference for writing documents agents consume — skills, AGENTS.md, CLAUDE.md — so the process stays predictable. |

### Code Quality & Review

| Name | Type | Path | Source | Description |
|---|---|---|---|---|
| clean-code | skill | [`skills/clean-code`](skills/clean-code) | own | Critical Uncle Bob — SOLID/boundaries/smells without cargo-cult |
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
| humanizer | skill | [`skills/humanizer`](skills/humanizer) | own (from [humanizer](https://github.com/blader/humanizer) `.` @ 225a6f3) | Rewrite AI-sounding prose (PRs, READMEs, docs) to remove AI tells without changing what it says |
| wait-what | skill | [`skills/wait-what`](skills/wait-what) | [skills](https://github.com/mattpocock/skills) `skills/productivity/wait-what` @ d81f3a1 | Stop and re-pitch the last message when it did not land — Simplified Technical English plus repo ubiquitous language. |

### Productivity

| Name | Type | Path | Source | Description |
|---|---|---|---|---|
| handoff | skill | [`skills/handoff`](skills/handoff) | [skills](https://github.com/mattpocock/skills) `skills/productivity/handoff` @ d81f3a1 | Compact the current conversation into a handoff document for another agent to pick up. |
| retro | skill | [`skills/retro`](skills/retro) | own | Weekly review of repeated failures, repeated commands and user corrections mined from past transcripts (`scripts/feedback-mine`; skill runs and mentions: `scripts/skill-activations`); each decision (script / rule / lint / hook / dismiss) goes in `feedback/LEDGER.md`. Design: assay `research/2026-10-04-mistake-log/` |
| session-retro | skill | [`skills/session-retro`](skills/session-retro) | own (from [skills](https://github.com/mattpocock/skills) `skills/engineering/retro` @ 4588b32) | Retrospective on one coding session: suggests environment fixes (navigation, checks, standards, tool economy). Renamed from `retro` to avoid clashing with the own `retro` |
| save-session | skill | [`skills/save-session`](skills/save-session) | own | Write a session summary + full conversation log to the Obsidian vault. |
| cursor-rules-sync | skill | [`skills/cursor-rules-sync`](skills/cursor-rules-sync) | own | Copy `~/.claude/rules` into a project's `.cursor/rules/*.mdc` as alwaysApply rules. |
| teach | skill | [`skills/teach`](skills/teach) | [skills](https://github.com/mattpocock/skills) `skills/productivity/teach` @ d81f3a1 | Teach the user a new skill or concept, within this workspace. |

### Python Engineering (package `python-engineering`)

| Name | Type | Path | Source | Description |
|---|---|---|---|---|
| py-data-modeling | skill | [`skills/python-engineering/py-data-modeling`](skills/python-engineering/py-data-modeling) | own | Model data so illegal states are unrepresentable; validate at boundaries. Use when designing dataclasses/models, replacing dict/bool piles, or validating external input. |
| py-idioms | skill | [`skills/python-engineering/py-idioms`](skills/python-engineering/py-idioms) | own | Pythonic idioms a reviewer expects — EAFP, comprehensions, pathlib, context managers. Use when making code more Pythonic, fixing exceptions, or PEP 8 layout. |
| py-reference | skill | [`skills/python-engineering/py-reference`](skills/python-engineering/py-reference) | own | Authoritative Python lookup — docs, PEPs, typing spec, stdlib, uv/ruff/mypy. Use when you need exact wording of a PEP, typing construct, stdlib module, or tool option. |
| py-rules | skill | [`skills/python-engineering/py-rules`](skills/python-engineering/py-rules) | own | Non-negotiables for any Python code. Load before writing, changing, or reviewing it. |
| py-testing | skill | [`skills/python-engineering/py-testing`](skills/python-engineering/py-testing) | own | pytest plus mypy --strict in the suite. Use when writing pytest, fixtures/parametrize, assert_type, or making typecheck part of tests. |
| py-tooling | skill | [`skills/python-engineering/py-tooling`](skills/python-engineering/py-tooling) | own | Python project on uv, ruff, mypy --strict with src layout. Use when starting/configuring a project, writing pyproject.toml, or replacing black/isort/flake8. |
| py-typing | skill | [`skills/python-engineering/py-typing`](skills/python-engineering/py-typing) | own | Type Python to pass mypy --strict. Use when adding hints, removing Any, generics/Protocols, or getting code through a strict checker. |

### Rust Engineering (package `rust-engineering`)

| Name | Type | Path | Source | Description |
|---|---|---|---|---|
| rust-performance | skill | [`skills/rust-engineering/rust-performance`](skills/rust-engineering/rust-performance) | own | Make Rust code faster or smaller: profile, shrink types, cut allocations, tune the release build. Use when Rust is slow, uses too much memory, or a hot path needs work. |
| rust-rules | skill | [`skills/rust-engineering/rust-rules`](skills/rust-engineering/rust-rules) | own | Non-negotiables for any Rust code. Load before writing, changing, fixing, or reviewing it, including a snippet in a chat answer. |

### Shell / CLI Engineering (package `cli-engineering`)

| Name | Type | Path | Source | Description |
|---|---|---|---|---|
| shell-cli-authoring | skill | [`skills/cli-engineering/shell-cli-authoring`](skills/cli-engineering/shell-cli-authoring) | own | Write a shell/CLI to standard — strict mode, getopts, --help/--version, sysexits. Use when writing or scaffolding a bash CLI, installer, wrapper, or adding flags/help. |
| shell-cli-docs | skill | [`skills/cli-engineering/shell-cli-docs`](skills/cli-engineering/shell-cli-docs) | own | Man page, README, or usage docs for a CLI. Use when documenting a script, writing a man page, or adding CLI usage docs. |
| shell-cli-reference | skill | [`skills/cli-engineering/shell-cli-reference`](skills/cli-engineering/shell-cli-reference) | own | Authoritative CLI standards lookup — clig.dev, GNU, POSIX, sysexits, man-pages. Use when you need exact wording of --help/--version, flags, exit codes, or man section order. |
| shell-rules | skill | [`skills/cli-engineering/shell-rules`](skills/cli-engineering/shell-rules) | own | Non-negotiables for any shell script or CLI tool. Load before writing, changing, or reviewing it. |
| shell-script-review | skill | [`skills/cli-engineering/shell-script-review`](skills/cli-engineering/shell-script-review) | own | Audit an existing shell script — ShellCheck, security, clig.dev, portability. Use when reviewing, auditing, or fixing a bash script against standards. |
| shell-testing | skill | [`skills/cli-engineering/shell-testing`](skills/cli-engineering/shell-testing) | own | bats-core or ShellSpec tests for a script's CLI contract and data path. Use when testing a bash script, writing bats/shellspec, or adding script coverage. |

### TypeScript Engineering (package `ts-engineering`)

| Name | Type | Path | Source | Description |
|---|---|---|---|---|
| ts-annotations-and-assertions | skill | [`skills/ts-engineering/ts-annotations-and-assertions`](skills/ts-engineering/ts-annotations-and-assertions) | own | satisfies vs annotation vs as — escape hatches used deliberately. Use when choosing satisfies/as/annotation, silencing errors, as const, or odd excess-property errors. |
| ts-config | skill | [`skills/ts-engineering/ts-config`](skills/ts-engineering/ts-config) | own | Write tsconfig to standard — strict plus flags strict omits, explicit module settings. Use when creating or fixing tsconfig, enabling strict, choosing moduleResolution, or setting up a TS project. |
| ts-generics-and-transforms | skill | [`skills/ts-engineering/ts-generics-and-transforms`](skills/ts-engineering/ts-generics-and-transforms) | own | TypeScript generics and derived types — constraints, inference, keyof/typeof, mapped and conditional types. Use when writing generics, deriving types, using infer, or mapped/conditional types. |
| ts-reference | skill | [`skills/ts-engineering/ts-reference`](skills/ts-engineering/ts-reference) | own | Authoritative TS lookup — Handbook, TSConfig, utility types, Total TypeScript index. Use when you need exact wording of a flag, utility, or Handbook feature. |
| ts-rules | skill | [`skills/ts-engineering/ts-rules`](skills/ts-engineering/ts-rules) | own | Non-negotiables for any TypeScript code. Load before writing, changing, or reviewing it. |
| ts-testing | skill | [`skills/ts-engineering/ts-testing`](skills/ts-engineering/ts-testing) | own | Vitest runtime tests plus type-level assertions (expectTypeOf, tsd). Use when testing typed code, writing type-level tests, or verifying a type misuse is rejected. |
| ts-types | skill | [`skills/ts-engineering/ts-types`](skills/ts-engineering/ts-types) | own | TypeScript types to standard — infer by default, unknown at edges, illegal states unrepresentable. Use when typing values/functions, removing any, modeling unions, or applying utility types. |

## Rules

| Name | Type | Path | Source | Description |
|---|---|---|---|---|
| code-comments.md | rule | [`rules/code-comments.md`](rules/code-comments.md) | own (from [anti-slop](https://github.com/miqdadbadjuber/anti-slop) `skills/antislop-code` @ 388cbe3) | What a code comment may say and how long; cut restatement, narration, banners |
| delegation.md | rule | [`rules/delegation.md`](rules/delegation.md) | own | Subagent brief, readback before launch, fixed hand-back result, check before relaying |
| engineering-discipline.md | rule | [`rules/engineering-discipline.md`](rules/engineering-discipline.md) | own | Think before coding, minimum code, surgical changes, verifiable goals, validate at boundaries |
| failure-evidence.md | rule | [`rules/failure-evidence.md`](rules/failure-evidence.md) | own | Evidence contract after tool failure — no false success |
| git-workflow.md | rule | [`rules/git-workflow.md`](rules/git-workflow.md) | own | Conventional commit format and the PR workflow |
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
| prompt | plugin | [`plugins/prompt`](plugins/prompt) | own | Prompt library, run as /prompt:<name> [input] |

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
