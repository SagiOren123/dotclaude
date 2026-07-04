# Engineering Workflow

Skills for code review, architecture, debugging, onboarding, issue management, and orchestrated dev pipelines.

## Matt Pocock skills

| Skill | Description | Source | Path |
|---|---|---|---|
| diagnosing-bugs | Disciplined diagnosis loop: reproduce → minimise → hypothesise → instrument → fix → regression-test (upstream renamed from `diagnose`) | skills | `repos/skills/skills/engineering/diagnosing-bugs/` |
| improve-codebase-architecture | Find deepening opportunities — consolidate modules, improve testability, refactor toward domain language | skills | `repos/skills/skills/engineering/improve-codebase-architecture/` |
| grill-with-docs | Challenge your plan against the existing domain model, sharpen terminology, update ADRs inline | skills | `repos/skills/skills/engineering/grill-with-docs/` |
| triage | Triage issues through a state machine driven by triage roles | skills | `repos/skills/skills/engineering/triage/` |
| zoom-out | Give broader context and higher-level perspective on unfamiliar code | skills | *(removed upstream — local copy frozen, no longer synced)* |
| review | Review changes along two axes: Standards and Spec — runs both in parallel sub-agents (upstream renamed to code-review) | skills | `repos/skills/skills/engineering/code-review/` |
| prototype | Build a throwaway prototype to answer a design question — sanity-check a state model or logic | skills | `repos/skills/skills/engineering/prototype/` |
| setup-matt-pocock-skills | Configure a repo for the engineering skills — issue tracker, triage label vocabulary, doc layout | skills | `repos/skills/skills/engineering/setup-matt-pocock-skills/` |
| scaffold-exercises | Create exercise directory structures with sections, problems, solutions, and explainers | skills | `repos/skills/skills/misc/scaffold-exercises/` |

## ECC (everything-claude-code)

| Skill | Description | Source | Path |
|---|---|---|---|
| architecture-decision-records | Create and maintain ADRs with standard format and decision tracking | ECC | `repos/everything-claude-code/skills/architecture-decision-records/` |
| codebase-onboarding | Structured onboarding to an unfamiliar codebase — map architecture, conventions, key flows | ECC | `repos/everything-claude-code/skills/codebase-onboarding/` |
| code-tour | Generate an interactive code tour for a repository | ECC | `repos/everything-claude-code/skills/code-tour/` |
| coding-standards | Define and enforce coding standards for a project | ECC | `repos/everything-claude-code/skills/coding-standards/` |
| documentation-lookup | Look up documentation for libraries, APIs, and frameworks with current examples | ECC | `repos/everything-claude-code/skills/documentation-lookup/` |
| rules-distill | Distill project conventions and patterns into reusable rules | ECC | `repos/everything-claude-code/skills/rules-distill/` |
| workspace-surface-audit | Audit all surfaces in a workspace for consistency, coverage, and gaps | ECC | `repos/everything-claude-code/skills/workspace-surface-audit/` |
| skill-stocktake | Inventory installed skills, check for gaps, suggest additions | ECC | `repos/everything-claude-code/skills/skill-stocktake/` |
| skill-comply | Verify skill compliance with standards and best practices | ECC | `repos/everything-claude-code/skills/skill-comply/` |
| plankton-code-quality | Code quality analysis — complexity, duplication, dead code, naming | ECC | `repos/everything-claude-code/skills/plankton-code-quality/` |
| codehealth-mcp | Real-time structural Code Health via CodeScene MCP — review before edits, gate commits/PRs | ECC | `repos/everything-claude-code/skills/codehealth-mcp/` |
| hookify-rules | Create and configure hookify rules — hook rule syntax and patterns | ECC | `repos/everything-claude-code/skills/hookify-rules/` |
| inherit-legacy-style | Prevent style drift when onboarding an AI agent onto a hand-written legacy project | ECC | `repos/everything-claude-code/skills/inherit-legacy-style/` |
| intent-driven-development | Turn ambiguous or high-impact changes into scoped, verifiable acceptance criteria | ECC | `repos/everything-claude-code/skills/intent-driven-development/` |
| skill-scout | Search local, marketplace, GitHub, and web skill sources before creating a new skill | ECC | `repos/everything-claude-code/skills/skill-scout/` |
| ralphinho-rfc-pipeline | RFC-driven multi-agent DAG execution with quality gates, merge queues, work unit orchestration | ECC | `repos/everything-claude-code/skills/ralphinho-rfc-pipeline/` |
| plan-orchestrate | Read a plan, decompose it into steps, and emit ready-to-paste /orchestrate agent chains | ECC | `repos/everything-claude-code/skills/plan-orchestrate/` |
| orch-add-feature | Orchestrate building a brand-new feature end to end — research, plan, TDD, review, gated commit | ECC | `repos/everything-claude-code/skills/orch-add-feature/` |
| orch-build-mvp | Orchestrate bootstrapping a working MVP from a design/spec doc into a running vertical slice | ECC | `repos/everything-claude-code/skills/orch-build-mvp/` |
| orch-change-feature | Orchestrate altering existing behavior to a new spec — update tests, change implementation, review | ECC | `repos/everything-claude-code/skills/orch-change-feature/` |
| orch-fix-defect | Orchestrate fixing a bug — reproduce as a failing regression test, fix to green, review, commit | ECC | `repos/everything-claude-code/skills/orch-fix-defect/` |
| orch-refine-code | Orchestrate a behavior-preserving refactor — restructure without changing behavior | ECC | `repos/everything-claude-code/skills/orch-refine-code/` |
| orch-pipeline | Shared orchestration engine for the orch-* skill family — gated Research-Plan-TDD-Review-Commit | ECC | `repos/everything-claude-code/skills/orch-pipeline/` |
| best-practices | Six-cut kernel (read first, write second, verify third) and its runnable ten-checkpoint loop | best-practices | `repos/best-practices/SKILL.md` |
| karpathy-guidelines | Behavioral guidelines to reduce LLM coding mistakes — surgical changes, surface assumptions | other-skills | `repos/other-skills/SKILL.md` |

## oh-my-claudecode

| Skill | Description | Source | Path |
|---|---|---|---|
| ai-slop-cleaner | Clean AI-generated code slop with a regression-safe, deletion-first workflow | oh-my-claudecode | `repos/oh-my-claudecode/skills/ai-slop-cleaner/` |
| ask | Process-first advisor routing to Claude, Codex, Gemini, Antigravity, Grok, or Cursor via `omc ask` | oh-my-claudecode | `repos/oh-my-claudecode/skills/ask/` |
| ccg | Claude-Codex-Gemini tri-model orchestration — Claude synthesizes results from parallel asks | oh-my-claudecode | `repos/oh-my-claudecode/skills/ccg/` |
| debug | Diagnose the current OMC session or repo state using logs, traces, state, and reproduction | oh-my-claudecode | `repos/oh-my-claudecode/skills/debug/` |
| deep-dive | 2-stage pipeline: trace (causal investigation) → deep-interview (requirements crystallization) | oh-my-claudecode | `repos/oh-my-claudecode/skills/deep-dive/` |
| deepinit | Deep codebase initialization with hierarchical AGENTS.md documentation | oh-my-claudecode | `repos/oh-my-claudecode/skills/deepinit/` |
| deep-interview | Socratic deep interview with mathematical ambiguity gating before execution approval | oh-my-claudecode | `repos/oh-my-claudecode/skills/deep-interview/` |
| external-context | Invoke parallel document-specialist agents for external web searches and documentation lookup | oh-my-claudecode | `repos/oh-my-claudecode/skills/external-context/` |
| local-build-reminder | Remind the user to rebuild OMC after editing TypeScript in a local dev fork | oh-my-claudecode | `repos/oh-my-claudecode/skills/local-build-reminder/` |
| mcp-setup | Configure popular MCP servers for enhanced agent capabilities | oh-my-claudecode | `repos/oh-my-claudecode/skills/mcp-setup/` |
| omc-doctor | Diagnose and fix oh-my-claudecode installation issues | oh-my-claudecode | `repos/oh-my-claudecode/skills/omc-doctor/` |
| omc-reference | OMC agent catalog, available tools, team pipeline routing, commit protocol, skills registry | oh-my-claudecode | `repos/oh-my-claudecode/skills/omc-reference/` |
| omc-setup | Install or refresh oh-my-claudecode for plugin, npm, and local-dev setups | oh-my-claudecode | `repos/oh-my-claudecode/skills/omc-setup/` |
| omc-teams | CLI-team runtime for claude/codex/gemini/antigravity/grok/cursor workers in tmux panes | oh-my-claudecode | `repos/oh-my-claudecode/skills/omc-teams/` |
| plan | Strategic planning with optional interview workflow | oh-my-claudecode | `repos/oh-my-claudecode/skills/plan/` |
| project-session-manager | Worktree-first dev environment manager for issues, PRs, and features | oh-my-claudecode | `repos/oh-my-claudecode/skills/project-session-manager/` |
| release | Generic release assistant — analyzes repo release rules, caches them, guides the release | oh-my-claudecode | `repos/oh-my-claudecode/skills/release/` |
| setup | Route install/update requests to the correct OMC setup, doctor, or MCP flow | oh-my-claudecode | `repos/oh-my-claudecode/skills/setup/` |
| skill | Manage local skills — list, add, remove, search, edit, setup wizard | oh-my-claudecode | `repos/oh-my-claudecode/skills/skill/` |
| skillify | Turn a repeatable workflow from the current session into a reusable OMC skill draft | oh-my-claudecode | `repos/oh-my-claudecode/skills/skillify/` |
| trace | Evidence-driven tracing lane orchestrating competing tracer hypotheses in team mode | oh-my-claudecode | `repos/oh-my-claudecode/skills/trace/` |
| verify | Verify that a change really works before claiming completion | oh-my-claudecode | `repos/oh-my-claudecode/skills/verify/` |
| ultraqa | QA cycling workflow — test, verify, fix, repeat until goal met | oh-my-claudecode | `repos/oh-my-claudecode/skills/ultraqa/` |
| visual-verdict | Structured visual QA verdict for screenshot-to-reference comparisons | oh-my-claudecode | `repos/oh-my-claudecode/skills/visual-verdict/` |
| wiki | Persistent markdown knowledge base that compounds across sessions (Karpathy model) | oh-my-claudecode | `repos/oh-my-claudecode/skills/wiki/` |

## compound-engineering-plugin

| Skill | Description | Source | Path |
|---|---|---|---|
| lfg | Run the full hands-off engineering pipeline from planning through a green PR | compound-engineering | `repos/compound-engineering-plugin/skills/lfg/` |
| ce-brainstorm | Explore vague or ambitious ideas into a right-sized requirements-only unified plan | compound-engineering | `repos/compound-engineering-plugin/skills/ce-brainstorm/` |
| ce-code-review | Structured code review for bugs, regressions, tests, and standards | compound-engineering | `repos/compound-engineering-plugin/skills/ce-code-review/` |
| ce-commit | Create a git commit with a clear, value-communication message | compound-engineering | `repos/compound-engineering-plugin/skills/ce-commit/` |
| ce-commit-push-pr | Commit, push, and open a PR, or write/rewrite a PR description | compound-engineering | `repos/compound-engineering-plugin/skills/ce-commit-push-pr/` |
| ce-compound | Document a recently solved problem or durable project vocabulary in docs/solutions | compound-engineering | `repos/compound-engineering-plugin/skills/ce-compound/` |
| ce-compound-refresh | Refresh docs/solutions learnings against the current codebase — audit stale/superseded entries | compound-engineering | `repos/compound-engineering-plugin/skills/ce-compound-refresh/` |
| ce-debug | Diagnosis loop for bugs and failing behavior — errors, stack traces, regressions, failed tests | compound-engineering | `repos/compound-engineering-plugin/skills/ce-debug/` |
| ce-doc-review | Review requirements, plans, or specs with role-specific lenses | compound-engineering | `repos/compound-engineering-plugin/skills/ce-doc-review/` |
| ce-dogfood | Hands-off, diff-scoped browser QA — maps flows, fixes small breakages, writes a dogfood report | compound-engineering | `repos/compound-engineering-plugin/skills/ce-dogfood/` |
| ce-explain | Turn a concept, diff, or recent work into a dense, visual explainer for personal learning | compound-engineering | `repos/compound-engineering-plugin/skills/ce-explain/` |
| ce-ideate | Generate and evaluate grounded ideas before choosing one to develop | compound-engineering | `repos/compound-engineering-plugin/skills/ce-ideate/` |
| ce-optimize | Run metric-driven optimization loops — search relevance, build performance, prompt quality | compound-engineering | `repos/compound-engineering-plugin/skills/ce-optimize/` |
| ce-plan | Create structured plans for multi-step work, software and non-software tasks | compound-engineering | `repos/compound-engineering-plugin/skills/ce-plan/` |
| ce-polish | Start the dev server, inspect the feature in browser, and iterate on polish | compound-engineering | `repos/compound-engineering-plugin/skills/ce-polish/` |
| ce-pov | Give a decisive, project-grounded verdict on adopting/switching an external technology | compound-engineering | `repos/compound-engineering-plugin/skills/ce-pov/` |
| ce-product-pulse | Generate time-windowed product pulse reports from configured signals | compound-engineering | `repos/compound-engineering-plugin/skills/ce-product-pulse/` |
| ce-promote | Draft launch or promotion copy for a shipped feature | compound-engineering | `repos/compound-engineering-plugin/skills/ce-promote/` |
| ce-proof | Publish, read, comment on, or edit markdown in Proof | compound-engineering | `repos/compound-engineering-plugin/skills/ce-proof/` |
| ce-resolve-pr-feedback | Resolve PR review feedback — address review comments and threads | compound-engineering | `repos/compound-engineering-plugin/skills/ce-resolve-pr-feedback/` |
| ce-riffrec-feedback-analysis | Analyze Riffrec feedback captures from bundles or standalone recordings | compound-engineering | `repos/compound-engineering-plugin/skills/ce-riffrec-feedback-analysis/` |
| ce-setup | Check Compound Engineering health and repo-local config | compound-engineering | `repos/compound-engineering-plugin/skills/ce-setup/` |
| ce-simplify-code | Simplify recently changed code for clarity, reuse, and efficiency while preserving behavior | compound-engineering | `repos/compound-engineering-plugin/skills/ce-simplify-code/` |
| ce-strategy | Create or update STRATEGY.md for product direction and roadmap | compound-engineering | `repos/compound-engineering-plugin/skills/ce-strategy/` |
| ce-sweep | Sweep configured feedback sources (Slack, GitHub Issues) and emit an /lfg-ready plan | compound-engineering | `repos/compound-engineering-plugin/skills/ce-sweep/` |
| ce-test-browser | Run browser tests for pages affected by the current branch or PR | compound-engineering | `repos/compound-engineering-plugin/skills/ce-test-browser/` |
| ce-test-xcode | Build and test iOS apps on simulator with XcodeBuildMCP | compound-engineering | `repos/compound-engineering-plugin/skills/ce-test-xcode/` |
| ce-work | Execute a plan or concrete work prompt end-to-end | compound-engineering | `repos/compound-engineering-plugin/skills/ce-work/` |
| ce-worktree | Set up isolated git worktrees for fresh work or attaching to an existing branch/PR | compound-engineering | `repos/compound-engineering-plugin/skills/ce-worktree/` |
