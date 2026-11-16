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
| deepen | skill | [`skills/deepen`](skills/deepen) | own (from [pstack](https://github.com/cursor/plugins/tree/main/pstack) `skills/sharpen` @ de8ee15) | Make a task deeper, not bigger, then rewrite the prompt to ask for that. |
| grill-me | skill | [`skills/grill-me`](skills/grill-me) | [skills](https://github.com/mattpocock/skills) `skills/productivity/grill-me` @ d81f3a1 | A relentless interview to sharpen a plan or design. |
| grill-with-docs | skill | [`skills/grill-with-docs`](skills/grill-with-docs) | [skills](https://github.com/mattpocock/skills) `skills/engineering/grill-with-docs` @ d81f3a1 | A relentless interview to sharpen a plan or design, which also creates docs (ADR's and glossary) as we go. |
| grilling | skill | [`skills/grilling`](skills/grilling) | own (from [skills](https://github.com/mattpocock/skills) `skills/productivity/grilling` @ 5863806) | Grill the user relentlessly about a plan, decision, or idea. Use when the user wants to stress-test their thinking, or uses any 'grill' trigger phrases. |
| measure-design | skill | [`skills/measure-design`](skills/measure-design) | own | Fix how a claim will be measured before running the trial. Use before a skill or prompt trial, a with/without comparison, a performance claim, or a research protocol that will claim one option is better. |
| prototype | skill | [`skills/prototype`](skills/prototype) | own (from [skills](https://github.com/mattpocock/skills) `skills/engineering/prototype` @ d81f3a1) | Build a throwaway prototype to answer a design question. Use when the user wants to sanity-check whether a state model or logic feels right, explore what a UI should look like, or see what code actually does at runtime. |

### Engineering Workflow

| Name | Type | Path | Source | Description |
|---|---|---|---|---|
| codebase-design | skill | [`skills/codebase-design`](skills/codebase-design) | own (from [skills](https://github.com/mattpocock/skills) `skills/engineering/codebase-design` @ a496f55) | Shared vocabulary for designing deep modules. Use when the user wants to design or improve a module's interface, find deepening opportunities, decide where a seam goes, make code more testable or AI-navigable, or when another skill needs the deep-module vocabulary. |
| contract-first | skill | [`skills/contract-first`](skills/contract-first) | own | Write a function's or module's contract before its body. Use when adding a new module, a public API, or an interface other modules call, or when changing one's contract. |
| domain-modeling | skill | [`skills/domain-modeling`](skills/domain-modeling) | [skills](https://github.com/mattpocock/skills) `skills/engineering/domain-modeling` @ d81f3a1 | Build and sharpen a project's domain model. Use when discussing codebase terminology, writing or editing a GLOSSARY.md, or recording or editing an ADR. |
| if-i-could-start-over | skill | [`skills/if-i-could-start-over`](skills/if-i-could-start-over) | own | Greenfield-hindsight triage — sort a codebase into Keep, Discard, Simplify, and Do-differently-if-rebuilding, then re-evaluate against an unanchored second read. Read-only; stops for your picks. |
| improve-codebase-architecture | skill | [`skills/improve-codebase-architecture`](skills/improve-codebase-architecture) | own | Scan a codebase for deepening opportunities, present them as a Markdown report (HTML when asked), then grill through whichever one you pick. |
| research | skill | [`skills/research`](skills/research) | own (from [skills](https://github.com/mattpocock/skills) `skills/engineering/research` @ 5863806) | Investigate a question against high-trust primary sources and capture the findings as a Markdown file in the repo. Use when the user wants a topic researched, docs or API facts gathered, or reading legwork delegated to a background agent. |
| tdd | skill | [`skills/tdd`](skills/tdd) | own (from [skills](https://github.com/mattpocock/skills) `skills/engineering/tdd` @ 49dd158) | Test-driven development. Use when the user wants to build features or fix bugs test-first, mentions "red-green-refactor", or wants integration tests. |
| testing | skill | [`skills/testing`](skills/testing) | own | Language-neutral rules for writing and reviewing tests. Use when writing tests, deciding what to test, or reviewing agent-written tests. Language tooling: py-rules, ts-rules, shell-rules, rust-rules; red-green loop and test anti-patterns: tdd. |
| verify | skill | [`skills/verify`](skills/verify) | own (from [oh-my-claudecode](https://github.com/Yeachan-Heo/oh-my-claudecode) `skills/verify` @ dc7ba1da4) | Verify that a change really works before you claim it done. Use when asked to prove or confirm a fix, feature, or refactor works. |
| writing-amazing-skills | skill | [`skills/writing-amazing-skills`](skills/writing-amazing-skills) | own | Write and edit skills that keep the decisions with you — the stance and the write/review steps. Craft is the `writing-for-agents` skill. |
| writing-for-agents | skill | [`skills/writing-for-agents`](skills/writing-for-agents) | own (from [skills](https://github.com/mattpocock/skills) `skills/productivity/writing-for-agents` @ d81f3a1) | Writing documents for agents. Use when creating or editing skills, or modifying AGENTS.md or CLAUDE.md. |

### Code Quality & Review

| Name | Type | Path | Source | Description |
|---|---|---|---|---|
| clean-code | skill | [`skills/clean-code`](skills/clean-code) | own | Critical Uncle Bob — SOLID, Clean Code smells, Clean Architecture boundaries, without cargo-cult. Use for Robert C. Martin, SOLID, Clean Code, or Clean Architecture judgment; Fowler moves: refactoring-pass; blocked by missing tests/seams: legacy-code-changes. |
| correct | skill | [`skills/correct`](skills/correct) | own (from [pstack](https://github.com/cursor/plugins/tree/main/pstack) `skills/correct` @ de8ee15) | Find the mistakes agents keep repeating in this repo and make each one impossible, at the highest level that works. |
| decision-review | skill | [`skills/decision-review`](skills/decision-review) | own | Review a diff against a fixed point: hunt inputs that break it, and judge each decision as the right change or a patch the codebase already answers better. Use to review a branch, work in progress, 'review since X', or as another skill's quality gate. Not for GitHub PR merge decisions (code-review) or proving tests pass (verify). |
| legacy-code-changes | skill | [`skills/legacy-code-changes`](skills/legacy-code-changes) | own (from [agent-rules-books](https://github.com/ciembor/agent-rules-books) `working-effectively-with-legacy-code` @ 893a88a) | Feathers-style legacy changes — characterization tests and seams before redesign. Use when behavior is unclear, tests are weak/missing, or seams are blocked; use refactoring-pass once tests exist. |
| make-pr-easy-to-review | skill | [`skills/make-pr-easy-to-review`](skills/make-pr-easy-to-review) | [cursor-team-kit](https://github.com/cursor/plugins/tree/main/cursor-team-kit) `skills/make-pr-easy-to-review` @ c47b128 | Prepare PRs for review by cleaning noisy history, improving PR descriptions, and adding reviewer guidance without changing code behavior. Use for "make this easy to review", "tidy this PR", "clean up commits", or "annotate the diff". |
| refactoring-pass | skill | [`skills/refactoring-pass`](skills/refactoring-pass) | own (from [agent-rules-books](https://github.com/ciembor/agent-rules-books) `refactoring` @ 893a88a) | Fowler-style refactoring — small-step, behavior-preserving. Use for a refactoring pass, cleanup around a change, or structural friction; use legacy-code-changes first if tests are weak. |
| static-performance | skill | [`skills/static-performance`](skills/static-performance) | own | Static performance analysis: material hot-path costs with execution evidence, a scaling cost model, and a cheaper form. Use for static performance review, optimization audit, or candidates before profiling. Not for profilers, benchmarks, waste hunts, or generic code review. |

### Content & Writing

| Name | Type | Path | Source | Description |
|---|---|---|---|---|
| sharpen | skill | [`skills/sharpen`](skills/sharpen) | own | Sharpen agent-facing wording (skills, rules, prompts, CLAUDE.md) without changing what it says. |
| humanizer | skill | [`skills/humanizer`](skills/humanizer) | own (from [humanizer](https://github.com/blader/humanizer) `.` @ b48c832, keeping the no-invention rule 4.0.0 dropped) | Rewrite AI-sounding text so it reads like the writer without changing what it says. Use when editing or reviewing prose for AI tells: not-X-but-Y contrasts, one-line closers, staged openers, forced triads, dashes everywhere, inflated claims, sales language, stock AI words, bold labels, or filler. |
| technical-writing | skill | [`skills/technical-writing`](skills/technical-writing) | own (from [pstack](https://github.com/cursor/plugins/tree/main/pstack) `skills/technical-writing` @ de8ee15) | Technical-writing standard for docs people read: Diátaxis mode, Google developer style, STE instructions, Global English. Use when writing or reviewing a README, how-to, reference, design doc, RFC, or PR description. |

### Productivity

| Name | Type | Path | Source | Description |
|---|---|---|---|---|
| handoff | skill | [`skills/handoff`](skills/handoff) | [skills](https://github.com/mattpocock/skills) `skills/productivity/handoff` @ a496f55 | Compact the current conversation into a handoff document for another agent to pick up. |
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
| git-workflow.md | rule | [`rules/git-workflow.md`](rules/git-workflow.md) | own (from [cbea.ms/git-commit](https://cbea.ms/git-commit/), [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/), and the kernel's [submitting-patches](https://docs.kernel.org/process/submitting-patches.html)) | Work on the current branch, commit message format, and the PR workflow |
| information-report.md | rule | [`rules/information-report.md`](rules/information-report.md) | own | Be extremely concise in chat replies; excludes code and commit messages |
| single-source-of-truth.md | rule | [`rules/single-source-of-truth.md`](rules/single-source-of-truth.md) | own | One meaning, one place — edit the canonical source; treat restatements as caches |

## Agents

| Name | Type | Path | Source | Description |
|---|---|---|---|---|
| minimalist | agent | [`agents/minimalist.md`](agents/minimalist.md) | own | Sufficiency. Use when scoping a feature, choosing between approaches, or asking "what's the smallest change?", "what shape should this take?", or "is this overbuilt?" — forward goal/design, not cleanup of existing waste. |
| onboarding-audit | agent | [`agents/onboarding-audit.md`](agents/onboarding-audit.md) | own | Cold-start audit of a repo. Use when inheriting a repo, or to check that a repo can be built, tested, and run from its own docs by someone with no prior knowledge. |
| sniff-detective | agent | [`agents/sniff-detective.md`](agents/sniff-detective.md) | own | Waste. Use proactively after writing or modifying code, when reviewing diffs, or when asked to deslop — existing waste/mistakes in the tree, not "what's enough for the goal". |

## Hooks

| Name | Type | Path | Source | Description |
|---|---|---|---|---|
| lint-edit | hook | [`hooks/lint-edit`](hooks/lint-edit) | own (from the `shell-rules`, `py-rules` and `rust-rules` tooling hooks) | PostToolUse(Write\|Edit) hook: shellcheck + shfmt on a shell file, ruff + mypy on a `.py` project, cargo fmt + clippy on a crate; findings exit 2 back to Claude |
| skill-telemetry.sh | hook | [`hooks/skill-telemetry.sh`](hooks/skill-telemetry.sh) | own | PostToolUse hook appending one JSONL row per Skill invocation, to measure which skills actually fire |

## Plugins

| Name | Type | Path | Source | Description |
|---|---|---|---|---|
| bash-lsp | plugin | [`plugins/bash-lsp`](plugins/bash-lsp) | own | Bash language server (bash-language-server) with ShellCheck diagnostics and code intelligence |
| prompt | plugin | [`plugins/prompt`](plugins/prompt) | own | Prompt library: one skill per proven prompt, run as /prompt:<name> [input] |
| pyrefly-lsp | plugin | [`plugins/pyrefly-lsp`](plugins/pyrefly-lsp) | own | Python language server (pyrefly) for type checking and code intelligence |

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
