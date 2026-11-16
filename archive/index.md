# Archive

The bookshelf: kept, never installed — `sync.sh` ignores `archive/`. To install an item, move it to the same path under `config/` and run `./sync.sh`.

Source `own` = written here. A `repos/` source is a vendored copy at that commit. Upstream licenses: `LICENSES/`.

- [Skills](#skills)
  - [Planning & Specs](#planning--specs)
  - [Engineering Workflow](#engineering-workflow)
  - [Code Quality & Review](#code-quality--review)
  - [Content & Writing](#content--writing)
  - [Productivity](#productivity)
  - [Testing](#testing)
  - [Security](#security)
  - [Frontend](#frontend)
  - [Backend](#backend)
  - [DevOps](#devops)
  - [AI Agents](#ai-agents)
  - [Agent Orchestration & Self-Improvement](#agent-orchestration--self-improvement)
  - [Languages](#languages)
  - [CSS Engineering (package `css-engineering`)](#css-engineering-package-css-engineering)
  - [Java Engineering (package `java-engineering`)](#java-engineering-package-java-engineering)
  - [Kubernetes Engineering (package `k8s-engineering`)](#kubernetes-engineering-package-k8s-engineering)
  - [React Engineering (package `react-engineering`)](#react-engineering-package-react-engineering)
  - [Spring Boot Engineering (package `spring-engineering`)](#spring-boot-engineering-package-spring-engineering)
- [Rules](#rules)
- [Agents](#agents)
- [Hooks](#hooks)

## Skills

### Planning & Specs

| Name | Type | Path | Source | Description |
|---|---|---|---|---|
| architecture-decision-records | skill | [`skills/architecture-decision-records`](skills/architecture-decision-records) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `skills/architecture-decision-records` @ ef648e01 | Capture decisions as structured ADRs with context and alternatives |
| loop-me | skill | [`skills/loop-me`](skills/loop-me) | [skills](https://github.com/mattpocock/skills) `skills/in-progress/loop-me` @ d81f3a1 | Grill me about specs for the workflows I want to build, within this workspace. |
| to-questionnaire | skill | [`skills/to-questionnaire`](skills/to-questionnaire) | [skills](https://github.com/mattpocock/skills) `skills/productivity/to-questionnaire` @ d81f3a1 | Turn a decision you cannot fully answer into a questionnaire for someone else to fill in. |
| to-spec | skill | [`skills/to-spec`](skills/to-spec) | own (from [skills](https://github.com/mattpocock/skills) `skills/engineering/to-spec` @ d81f3a1) | Turn the current conversation into a spec on the issue tracker |
| to-tickets | skill | [`skills/to-tickets`](skills/to-tickets) | [skills](https://github.com/mattpocock/skills) `skills/engineering/to-tickets` @ 49dd158 | Break a plan into tracer-bullet tickets with declared blocking edges |
| wayfinder | skill | [`skills/wayfinder`](skills/wayfinder) | [skills](https://github.com/mattpocock/skills) `skills/engineering/wayfinder` @ a496f55 | Map oversized work as decision tickets and resolve them one at a time |

### Engineering Workflow

| Name | Type | Path | Source | Description |
|---|---|---|---|---|
| ask-matt | skill | [`skills/ask-matt`](skills/ask-matt) | [skills](https://github.com/mattpocock/skills) `skills/engineering/ask-matt` @ d81f3a1 | Ask which skill or flow fits your situation. A router over the skills in this repo. |
| codebase-onboarding | skill | [`skills/codebase-onboarding`](skills/codebase-onboarding) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `skills/codebase-onboarding` @ ef648e01 | Generate an onboarding guide and starter CLAUDE.md for an unfamiliar repo |
| diagnosing-bugs | skill | [`skills/diagnosing-bugs`](skills/diagnosing-bugs) | own (from [skills](https://github.com/mattpocock/skills) `skills/engineering/diagnosing-bugs` @ 49dd158) | Diagnosis loop for hard bugs and performance regressions. |
| implement | skill | [`skills/implement`](skills/implement) | [skills](https://github.com/mattpocock/skills) `skills/engineering/implement` @ 49dd158 | Implement a piece of work based on a spec or set of tickets. |
| lfg | skill | [`skills/lfg`](skills/lfg) | [compound-engineering-plugin](https://github.com/EveryInc/compound-engineering-plugin) `skills/lfg` @ 9af474a7 | Hands-off pipeline: plan, implement, review, commit, push, open a PR, watch CI |
| mermaid-diagrams | skill | [`skills/mermaid-diagrams`](skills/mermaid-diagrams) | own | Evidence-traced Mermaid diagrams picked by subject shape |
| orch-add-feature | skill | [`skills/orch-add-feature`](skills/orch-add-feature) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `skills/orch-add-feature` @ ef648e01 | Orchestrate a new feature end to end, delegating each phase to an ECC agent |
| rollout-plan | skill | [`skills/rollout-plan`](skills/rollout-plan) | own | Expand, migrate, contract for data, schema, API and deploy changes, with rollback and a watch signal per step |
| scaffold-exercises | skill | [`skills/scaffold-exercises`](skills/scaffold-exercises) | [skills](https://github.com/mattpocock/skills) `skills/misc/scaffold-exercises` @ d81f3a1 | Create exercise directory structures with sections, problems, solutions, and explainers that pass linting. |
| setup-matt-pocock-skills | skill | [`skills/setup-matt-pocock-skills`](skills/setup-matt-pocock-skills) | [skills](https://github.com/mattpocock/skills) `skills/engineering/setup-matt-pocock-skills` @ d81f3a1 | One-time repo setup for the engineering skills — tracker, labels, doc layout |
| setup-pre-commit | skill | [`skills/setup-pre-commit`](skills/setup-pre-commit) | [skills](https://github.com/mattpocock/skills) `skills/misc/setup-pre-commit` @ d81f3a1 | Set up Husky pre-commit hooks with lint-staged (Prettier), type checking, and tests in the current repo. |
| setup-ts-deep-modules | skill | [`skills/setup-ts-deep-modules`](skills/setup-ts-deep-modules) | [skills](https://github.com/mattpocock/skills) `skills/in-progress/setup-ts-deep-modules` @ d81f3a1 | Wire dependency-cruiser so each TypeScript package is a deep module behind entry-point files |
| triage | skill | [`skills/triage`](skills/triage) | [skills](https://github.com/mattpocock/skills) `skills/engineering/triage` @ d81f3a1 | Move issues and external PRs through triage roles into agent-ready briefs |
| wizard | skill | [`skills/wizard`](skills/wizard) | [skills](https://github.com/mattpocock/skills) `skills/engineering/wizard` @ d81f3a1 | Generate a bash wizard that walks a human through a manual procedure |
| writing-great-skills | skill | [`skills/writing-great-skills`](skills/writing-great-skills) | [skills](https://github.com/mattpocock/skills) `skills/productivity/writing-for-agents` @ d81f3a1 | Renamed upstream to writing-for-agents — kept so sync removes the old install path. |
| zoom-out | skill | [`skills/zoom-out`](skills/zoom-out) | own | Tell the agent to zoom out and give broader context or a higher-level perspective |

### Code Quality & Review

| Name | Type | Path | Source | Description |
|---|---|---|---|---|
| ce-code-review | skill | [`skills/ce-code-review`](skills/ce-code-review) | [compound-engineering-plugin](https://github.com/EveryInc/compound-engineering-plugin) `skills/ce-code-review` @ 9af474a7 | Structured review for bugs, regressions, tests, and standards |
| clean-code | skill | [`skills/clean-code`](skills/clean-code) | own | Critical Uncle Bob — SOLID, Clean Code smells, Clean Architecture boundaries, without cargo-cult. Use for Robert C. Martin, SOLID, Clean Code, or Clean Architecture judgment; Fowler moves: refactoring-pass; blocked by missing tests/seams: legacy-code-changes. |
| code-review | skill | [`skills/code-review`](skills/code-review) | [skills](https://github.com/mattpocock/skills) `skills/engineering/code-review` @ d81f3a1 | Dual-axis review of a branch or PR: repo standards plus originating spec |
| cold-warm-review | skill | [`skills/cold-warm-review`](skills/cold-warm-review) | own | Parallel cold and warm review of a diff before shipping, merged by severity |
| pr-review | skill | [`skills/pr-review`](skills/pr-review) | own |  |
| receipts | skill | [`skills/receipts`](skills/receipts) | own | Audit a named corpus so every claim shows its receipts — backed and stated once |
| static-hotpath-audit | skill | [`skills/static-hotpath-audit`](skills/static-hotpath-audit) | own |  |
| static-hotpath-audit-v2 | skill | [`skills/static-hotpath-audit-v2`](skills/static-hotpath-audit-v2) | own |  |
| thermo-nuclear-code-quality-review | skill | [`skills/thermo-nuclear-code-quality-review`](skills/thermo-nuclear-code-quality-review) | own (from [cursor-team-kit](https://github.com/cursor/plugins/tree/main/cursor-team-kit) `skills/thermo-nuclear-code-quality-review` @ c47b128) | Extremely strict maintainability review: abstraction quality, giant files, spaghetti-condition growth |
| verify-this | skill | [`skills/verify-this`](skills/verify-this) | own |  |

### Content & Writing

| Name | Type | Path | Source | Description |
|---|---|---|---|---|
| article-writing | skill | [`skills/article-writing`](skills/article-writing) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `skills/article-writing` @ ef648e01 | Long-form articles and guides in a voice derived from supplied examples |
| brand-voice | skill | [`skills/brand-voice`](skills/brand-voice) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `skills/brand-voice` @ ef648e01 | Build a reusable writing style profile from real posts, docs, and site copy |
| caveman | skill | [`skills/caveman`](skills/caveman) | own | Ultra-compressed replies — roughly 75% fewer tokens, full technical accuracy |
| content-engine | skill | [`skills/content-engine`](skills/content-engine) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `skills/content-engine` @ ef648e01 | Platform-native content systems for X, LinkedIn, TikTok, YouTube, and newsletters |
| crosspost | skill | [`skills/crosspost`](skills/crosspost) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `skills/crosspost` @ ef648e01 | Distribute content across X, LinkedIn, Threads, and Bluesky, adapted per platform |
| seo | skill | [`skills/seo`](skills/seo) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `skills/seo` @ ef648e01 | Technical SEO, on-page, structured data, Core Web Vitals, and keyword mapping |
| sharpening-wording | skill | [`skills/sharpening-wording`](skills/sharpening-wording) | own | Sharpen vague wording into precise phrasing; explicit invocation only. Superseded by the installed `sharpen` skill |
| video-editing | skill | [`skills/video-editing`](skills/video-editing) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `skills/video-editing` @ ef648e01 | AI-assisted video editing from raw capture through FFmpeg, Remotion, and polish |
| wait-what | skill | [`skills/wait-what`](skills/wait-what) | [skills](https://github.com/mattpocock/skills) `skills/productivity/wait-what` @ d81f3a1 | Stop and re-pitch the last message when it did not land — Simplified Technical English plus repo ubiquitous language. |
| writing-beats | skill | [`skills/writing-beats`](skills/writing-beats) | [skills](https://github.com/mattpocock/skills) `skills/in-progress/writing-beats` @ d81f3a1 | Writing, exploit — assemble raw material into a journey of beats, grounding each term before a beat leans on it. |
| writing-fragments | skill | [`skills/writing-fragments`](skills/writing-fragments) | [skills](https://github.com/mattpocock/skills) `skills/in-progress/writing-fragments` @ d81f3a1 | Writing, explore — mine raw fragments, no structure yet. |
| writing-shape | skill | [`skills/writing-shape`](skills/writing-shape) | [skills](https://github.com/mattpocock/skills) `skills/in-progress/writing-shape` @ d81f3a1 | Writing, exploit — shape raw material into an article, paragraph by paragraph. |

### Productivity

| Name | Type | Path | Source | Description |
|---|---|---|---|---|
| action-log | skill | [`skills/action-log`](skills/action-log) | own | Append-only action log for long agent tasks, for audit and resume (trial) |
| ck | skill | [`skills/ck`](skills/ck) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `skills/ck` @ ef648e01 | Per-project memory that auto-loads context and tracks sessions with git activity |
| claude-handoff | skill | [`skills/claude-handoff`](skills/claude-handoff) | [skills](https://github.com/mattpocock/skills) `skills/in-progress/claude-handoff` @ d81f3a1 | Hand the current conversation off to a fresh background agent that picks up the work immediately. |
| cursor-rules-sync | skill | [`skills/cursor-rules-sync`](skills/cursor-rules-sync) | own | Copy `~/.claude/rules` into a project's `.cursor/rules/*.mdc` as alwaysApply rules. |
| github-top-starred-repos-scan | skill | [`skills/github-top-starred-repos-scan`](skills/github-top-starred-repos-scan) | own | Sweep GitHub by stars and topics, then judge every hit against what you already star, clone and wrote by hand |
| knowledge-ops | skill | [`skills/knowledge-ops`](skills/knowledge-ops) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `skills/knowledge-ops` @ ef648e01 | Ingest, sync, and search a knowledge base across files, MCP memory, and vectors |
| obsidian-syntax | skill | [`skills/obsidian-syntax`](skills/obsidian-syntax) | own | Write and audit Obsidian Flavored Markdown — wikilinks, embeds, callouts, tags |
| obsidian-todo | skill | [`skills/obsidian-todo`](skills/obsidian-todo) | own | Create and edit vault todo notes on the Templates/Todo.md schema |
| obsidian-vault | skill | [`skills/obsidian-vault`](skills/obsidian-vault) | own | Search, create, and manage notes in the Obsidian vault with wikilinks and index notes. |
| remember | skill | [`skills/remember`](skills/remember) | [oh-my-claudecode](https://github.com/Yeachan-Heo/oh-my-claudecode) `skills/remember` @ dc7ba1da4 | Review reusable project knowledge and decide what belongs in project memory, notepad, or durable docs. |
| research-ops | skill | [`skills/research-ops`](skills/research-ops) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `skills/research-ops` @ ef648e01 | Evidence-first current-state research workflow for ECC. |
| retro | skill | [`skills/retro`](skills/retro) | own | Weekly review of repeated failures, repeated commands and user corrections mined from past transcripts (`scripts/feedback-mine`; skill runs and mentions: `scripts/skill-activations`); each decision (script / rule / lint / hook / dismiss) goes in `feedback/LEDGER.md`. Design: assay `research/2026-10-04-mistake-log/` |
| save-session | skill | [`skills/save-session`](skills/save-session) | own | Write a session summary + full conversation log to the Obsidian vault. |
| search-first | skill | [`skills/search-first`](skills/search-first) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `skills/search-first` @ ef648e01 | Search for existing tools and libraries before writing custom code |
| session-retro | skill | [`skills/session-retro`](skills/session-retro) | own (from [skills](https://github.com/mattpocock/skills) `skills/engineering/retro` @ 4588b32) | Retrospective on one coding session: suggests environment fixes (navigation, checks, standards, tool economy). Renamed from `retro` to avoid clashing with the own `retro` |
| trip-planner | skill | [`skills/trip-planner`](skills/trip-planner) | own | Plan a trip — interview, parallel Haiku research agents, then a self-contained responsive HTML itinerary with legs, hikes and booking deadlines |

### Testing

| Name | Type | Path | Source | Description |
|---|---|---|---|---|
| ai-regression-testing | skill | [`skills/ai-regression-testing`](skills/ai-regression-testing) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `skills/ai-regression-testing` @ ef648e01 | Regression testing for AI-written code, catching same-model blind spots |
| benchmark | skill | [`skills/benchmark`](skills/benchmark) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `skills/benchmark` @ ef648e01 | Measure performance baselines, detect regressions across PRs, and compare stack alternatives. |
| benchmark-optimization-loop | skill | [`skills/benchmark-optimization-loop`](skills/benchmark-optimization-loop) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `skills/benchmark-optimization-loop` @ ef648e01 | Benchmark variants repeatedly and pick the best by measurement |
| browser-qa | skill | [`skills/browser-qa`](skills/browser-qa) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `skills/browser-qa` @ ef648e01 | Automate visual testing and UI interaction checks with browser automation after deploy. |
| e2e-testing | skill | [`skills/e2e-testing`](skills/e2e-testing) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `skills/e2e-testing` @ ef648e01 | Playwright E2E — Page Object Model, CI integration, and flaky test strategy |
| gan-style-harness | skill | [`skills/gan-style-harness`](skills/gan-style-harness) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `skills/gan-style-harness` @ ef648e01 | Generator-Evaluator harness that iterates an app to a quality threshold |
| migrate-to-shoehorn | skill | [`skills/migrate-to-shoehorn`](skills/migrate-to-shoehorn) | [skills](https://github.com/mattpocock/skills) `skills/misc/migrate-to-shoehorn` @ d81f3a1 | Migrate test files from `as` type assertions to @total-typescript/shoehorn. |
| tdd-workflow | skill | [`skills/tdd-workflow`](skills/tdd-workflow) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `skills/tdd-workflow` @ ef648e01 | Enforce TDD with 80%+ coverage across unit, integration, and E2E |
| verification-loop | skill | [`skills/verification-loop`](skills/verification-loop) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `skills/verification-loop` @ ef648e01 | A comprehensive verification system for Claude Code sessions. |

### Security

| Name | Type | Path | Source | Description |
|---|---|---|---|---|
| defi-amm-security | skill | [`skills/defi-amm-security`](skills/defi-amm-security) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `skills/defi-amm-security` @ ef648e01 | Solidity AMM checklist — reentrancy, CEI, oracle manipulation, and slippage |
| django-security | skill | [`skills/django-security`](skills/django-security) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `skills/django-security` @ ef648e01 | Django authn/authz, CSRF, injection and XSS prevention, and secure deploy |
| gateguard | skill | [`skills/gateguard`](skills/gateguard) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `skills/gateguard` @ ef648e01 | Fact-forcing gate that blocks edits until concrete investigation is done |
| laravel-security | skill | [`skills/laravel-security`](skills/laravel-security) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `skills/laravel-security` @ ef648e01 | Laravel authn/authz, Eloquent safety, CSRF, XSS, and API security |
| llm-trading-agent-security | skill | [`skills/llm-trading-agent-security`](skills/llm-trading-agent-security) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `skills/llm-trading-agent-security` @ ef648e01 | Guard trading agents with wallet authority — spend limits, simulation, breakers |
| safety-guard | skill | [`skills/safety-guard`](skills/safety-guard) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `skills/safety-guard` @ ef648e01 | Prevent destructive operations on production systems and autonomous agent runs. |
| security-bounty-hunter | skill | [`skills/security-bounty-hunter`](skills/security-bounty-hunter) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `skills/security-bounty-hunter` @ ef648e01 | Hunt remotely reachable, bounty-worthy vulnerabilities, not local noise |
| security-review | skill | [`skills/security-review`](skills/security-review) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `skills/security-review` @ ef648e01 | Comprehensive security checklist and patterns for auth, input, secrets, and APIs. |
| security-scan | skill | [`skills/security-scan`](skills/security-scan) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `skills/security-scan` @ ef648e01 | Scan .claude config for vulnerabilities and injection risks via AgentShield |
| springboot-security | skill | [`skills/springboot-security`](skills/springboot-security) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `skills/springboot-security` @ ef648e01 | Spring Security authn/authz, CSRF, secrets, headers, and rate limiting |

### Frontend

| Name | Type | Path | Source | Description |
|---|---|---|---|---|
| accessibility | skill | [`skills/accessibility`](skills/accessibility) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `skills/accessibility` @ ef648e01 | Design, implement, and audit inclusive digital products using WCAG 2.2 Level AA. |
| biome-hooks | skill | [`skills/biome-hooks`](skills/biome-hooks) | own | Set up Biome as the single format+lint tool for a JS/TS project and wire PostToolUse hooks. |
| design-system | skill | [`skills/design-system`](skills/design-system) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `skills/design-system` @ ef648e01 | Generate or audit design systems, check visual consistency, and review styling PRs. |
| frontend-patterns | skill | [`skills/frontend-patterns`](skills/frontend-patterns) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `skills/frontend-patterns` @ ef648e01 | Frontend development patterns for React, Next.js, state management, performance optimization, and UI best practices. |
| liquid-glass-design | skill | [`skills/liquid-glass-design`](skills/liquid-glass-design) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `skills/liquid-glass-design` @ ef648e01 | iOS 26 Liquid Glass material for SwiftUI, UIKit, and WidgetKit |
| motion-foundations | skill | [`skills/motion-foundations`](skills/motion-foundations) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `skills/motion-foundations` @ ef648e01 | Motion tokens, springs, and a11y/SSR safety for motion/react — the base layer |
| react-patterns | skill | [`skills/react-patterns`](skills/react-patterns) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `skills/react-patterns` @ ef648e01 | React 18/19 hooks discipline, server/client boundaries, Suspense, and a11y |

### Backend

| Name | Type | Path | Source | Description |
|---|---|---|---|---|
| api-design | skill | [`skills/api-design`](skills/api-design) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `skills/api-design` @ ef648e01 | REST design — resource naming, status codes, pagination, versioning, rate limits |
| backend-patterns | skill | [`skills/backend-patterns`](skills/backend-patterns) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `skills/backend-patterns` @ ef648e01 | Backend architecture, API design, and server-side practice for Node/Express/Next |
| database-migrations | skill | [`skills/database-migrations`](skills/database-migrations) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `skills/database-migrations` @ ef648e01 | Schema and data migrations, rollbacks, and zero-downtime deploys across ORMs |
| error-handling | skill | [`skills/error-handling`](skills/error-handling) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `skills/error-handling` @ ef648e01 | Typed errors, boundaries, retries, and circuit breakers across TS, Python, and Go |
| fastapi-patterns | skill | [`skills/fastapi-patterns`](skills/fastapi-patterns) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `skills/fastapi-patterns` @ ef648e01 | FastAPI structure, Pydantic v2, dependency injection, async handlers, and pytest |
| hexagonal-architecture | skill | [`skills/hexagonal-architecture`](skills/hexagonal-architecture) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `skills/hexagonal-architecture` @ ef648e01 | Ports and adapters with clear domain boundaries and testable use cases |
| mcp-server-patterns | skill | [`skills/mcp-server-patterns`](skills/mcp-server-patterns) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `skills/mcp-server-patterns` @ ef648e01 | Build MCP servers with the Node/TypeScript SDK — tools, resources, prompts, Zod |
| postgres-patterns | skill | [`skills/postgres-patterns`](skills/postgres-patterns) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `skills/postgres-patterns` @ ef648e01 | PostgreSQL query optimization, schema design, indexing, and security |
| prisma-patterns | skill | [`skills/prisma-patterns`](skills/prisma-patterns) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `skills/prisma-patterns` @ ef648e01 | Prisma schema, queries, transactions, and its sharp edges in serverless |
| redis-patterns | skill | [`skills/redis-patterns`](skills/redis-patterns) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `skills/redis-patterns` @ ef648e01 | Redis structures, caching, distributed locks, rate limiting, and pub/sub |

### DevOps

| Name | Type | Path | Source | Description |
|---|---|---|---|---|
| config-gc | skill | [`skills/config-gc`](skills/config-gc) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `skills/config-gc` @ ef648e01 | Periodic ~/.claude cleanup of stale, orphaned, or low-value config |
| deployment-patterns | skill | [`skills/deployment-patterns`](skills/deployment-patterns) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `skills/deployment-patterns` @ ef648e01 | CI/CD pipelines, containerization, health checks, and rollback strategy |
| docker-patterns | skill | [`skills/docker-patterns`](skills/docker-patterns) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `skills/docker-patterns` @ ef648e01 | Docker and Compose for local dev, container security, and networking |
| git-guardrails-claude-code | skill | [`skills/git-guardrails-claude-code`](skills/git-guardrails-claude-code) | [skills](https://github.com/mattpocock/skills) `skills/misc/git-guardrails-claude-code` @ d81f3a1 | Hooks that block destructive git commands before they execute |
| git-workflow | skill | [`skills/git-workflow`](skills/git-workflow) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `skills/git-workflow` @ ef648e01 | Branching, commit conventions, merge vs rebase, and conflict resolution |
| github-ops | skill | [`skills/github-ops`](skills/github-ops) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `skills/github-ops` @ ef648e01 | Issue triage, PR management, CI, and releases via the gh CLI |
| kubernetes-patterns | skill | [`skills/kubernetes-patterns`](skills/kubernetes-patterns) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `skills/kubernetes-patterns` @ ef648e01 | Kubernetes workloads, RBAC, probes, autoscaling, and kubectl debugging |
| opensource-pipeline | skill | [`skills/opensource-pipeline`](skills/opensource-pipeline) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `skills/opensource-pipeline` @ ef648e01 | Fork, sanitize, and package a private project for safe public release |
| production-audit | skill | [`skills/production-audit`](skills/production-audit) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `skills/production-audit` @ ef648e01 | Local-evidence production readiness audit for shipped apps and pre-launch reviews |
| repo-scan | skill | [`skills/repo-scan`](skills/repo-scan) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `skills/repo-scan` @ ef648e01 | Audit every source file, detect vendored libraries, verdict per module |

### AI Agents

| Name | Type | Path | Source | Description |
|---|---|---|---|---|
| agent-eval | skill | [`skills/agent-eval`](skills/agent-eval) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `skills/agent-eval` @ ef648e01 | Head-to-head coding-agent comparison on pass rate, cost, time, and consistency |
| agent-harness-construction | skill | [`skills/agent-harness-construction`](skills/agent-harness-construction) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `skills/agent-harness-construction` @ ef648e01 | Design and optimize AI agent action spaces, tool definitions, and observation formatting for higher completion rates. |
| agent-introspection-debugging | skill | [`skills/agent-introspection-debugging`](skills/agent-introspection-debugging) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `skills/agent-introspection-debugging` @ ef648e01 | Self-debugging workflow for agent failures — capture, diagnose, recover, report |
| agent-self-evaluation | skill | [`skills/agent-self-evaluation`](skills/agent-self-evaluation) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `skills/agent-self-evaluation` @ ef648e01 | Self-rate finished output on five axes with evidence and a 1-5 scorecard |
| agentic-engineering | skill | [`skills/agentic-engineering`](skills/agentic-engineering) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `skills/agentic-engineering` @ ef648e01 | Operate as an agentic engineer using eval-first execution, decomposition, and cost-aware model routing. |
| autonomous-loops | skill | [`skills/autonomous-loops`](skills/autonomous-loops) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `skills/autonomous-loops` @ ef648e01 | Autonomous loop architectures, from sequential pipelines to multi-agent DAGs |
| autopilot | skill | [`skills/autopilot`](skills/autopilot) | [oh-my-claudecode](https://github.com/Yeachan-Heo/oh-my-claudecode) `skills/autopilot` @ dc7ba1da4 | Full autonomous execution from idea to working code. |
| eval-harness | skill | [`skills/eval-harness`](skills/eval-harness) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `skills/eval-harness` @ ef648e01 | Formal evaluation framework for Claude Code sessions implementing eval-driven development (EDD) principles. |
| prompt-optimizer | skill | [`skills/prompt-optimizer`](skills/prompt-optimizer) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `skills/prompt-optimizer` @ ef648e01 | Analyze a raw prompt and return an optimized rewrite; advisory only, never executes |

### Agent Orchestration & Self-Improvement

| Name | Type | Path | Source | Description |
|---|---|---|---|---|
| agentic-os | skill | [`skills/agentic-os`](skills/agentic-os) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `skills/agentic-os` @ ef648e01 | Persistent multi-agent OS on Claude Code — kernel, specialists, file-based memory |
| autoresearch | skill | [`skills/autoresearch`](skills/autoresearch) | [oh-my-claudecode](https://github.com/Yeachan-Heo/oh-my-claudecode) `skills/autoresearch` @ dc7ba1da4 | Stateful single-mission improvement loop with an evaluator contract and decision logs |
| claude-devfleet | skill | [`skills/claude-devfleet`](skills/claude-devfleet) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `skills/claude-devfleet` @ ef648e01 | Dispatch parallel agents across isolated worktrees and read their reports |
| continuous-learning-v2 | skill | [`skills/continuous-learning-v2`](skills/continuous-learning-v2) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `skills/continuous-learning-v2` @ ef648e01 | Instinct-based learning from sessions, scored and evolved into skills |
| council | skill | [`skills/council`](skills/council) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `skills/council` @ ef648e01 | Convene a four-voice council for ambiguous decisions, tradeoffs, and go/no-go calls. |
| dynamic-workflow-mode | skill | [`skills/dynamic-workflow-mode`](skills/dynamic-workflow-mode) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `skills/dynamic-workflow-mode` @ ef648e01 | Task-local harnesses, eval gates, and reusable skill extraction |
| open-prose | skill | [`skills/open-prose`](skills/open-prose) | [prose](https://github.com/openprose/prose) `skills/open-prose` @ 0ab7237 | Declarative Markdown contracts for standing agent jobs; reruns only when an input changes |
| parallel-execution-optimizer | skill | [`skills/parallel-execution-optimizer`](skills/parallel-execution-optimizer) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `skills/parallel-execution-optimizer` @ ef648e01 | Speed a task up with concurrent agents and batched calls, without losing correctness |
| ralph | skill | [`skills/ralph`](skills/ralph) | [oh-my-claudecode](https://github.com/Yeachan-Heo/oh-my-claudecode) `skills/ralph` @ dc7ba1da4 | Self-referential loop until task completion with configurable verification reviewer. |
| ralplan | skill | [`skills/ralplan`](skills/ralplan) | [oh-my-claudecode](https://github.com/Yeachan-Heo/oh-my-claudecode) `skills/ralplan` @ dc7ba1da4 | Consensus planning entrypoint that auto-gates vague ralph/autopilot/team requests before execution. |
| self-improve | skill | [`skills/self-improve`](skills/self-improve) | [oh-my-claudecode](https://github.com/Yeachan-Heo/oh-my-claudecode) `skills/self-improve` @ dc7ba1da4 | Autonomous evolutionary code improvement engine with tournament selection. |
| team | skill | [`skills/team`](skills/team) | [oh-my-claudecode](https://github.com/Yeachan-Heo/oh-my-claudecode) `skills/team` @ dc7ba1da4 | N coordinated agents on shared task list using Claude Code implicit agent teams. |
| team-agent-orchestration | skill | [`skills/team-agent-orchestration`](skills/team-agent-orchestration) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `skills/team-agent-orchestration` @ ef648e01 | Agent squads with work items, ownership, Kanban, and merge gates |
| team-builder | skill | [`skills/team-builder`](skills/team-builder) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `skills/team-builder` @ ef648e01 | Interactive agent picker for composing and dispatching parallel teams. |

### Languages

| Name | Type | Path | Source | Description |
|---|---|---|---|---|
| dart-flutter-patterns | skill | [`skills/dart-flutter-patterns`](skills/dart-flutter-patterns) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `skills/dart-flutter-patterns` @ ef648e01 | Dart and Flutter null safety, state management, routing, and clean architecture |
| dotnet-patterns | skill | [`skills/dotnet-patterns`](skills/dotnet-patterns) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `skills/dotnet-patterns` @ ef648e01 | Idiomatic C# and .NET — dependency injection, async/await, and conventions |
| go-rules | skill | [`skills/go-rules`](skills/go-rules) | own | Non-negotiables for any Go code: errors and wrapping, interfaces and zero values, goroutines/context/channels, table tests and -race, go.mod, gofmt/vet/go fix/golangci-lint, and spec/stdlib lookups. Load before writing, changing, fixing, or reviewing it, including a snippet in a chat answer. |
| golang-patterns | skill | [`skills/golang-patterns`](skills/golang-patterns) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `skills/golang-patterns` @ ef648e01 | Idiomatic Go patterns, best practices, and conventions for building robust, efficient, and maintainable Go applications. |
| kotlin-coroutines-flows | skill | [`skills/kotlin-coroutines-flows`](skills/kotlin-coroutines-flows) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `skills/kotlin-coroutines-flows` @ ef648e01 | Kotlin coroutines and Flow — structured concurrency, StateFlow, and testing |
| laravel-patterns | skill | [`skills/laravel-patterns`](skills/laravel-patterns) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `skills/laravel-patterns` @ ef648e01 | Laravel routing, Eloquent, service layers, queues, events, and API resources |
| python-patterns | skill | [`skills/python-patterns`](skills/python-patterns) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `skills/python-patterns` @ ef648e01 | Pythonic idioms, PEP 8, and type hints for maintainable Python |
| quarkus-patterns | skill | [`skills/quarkus-patterns`](skills/quarkus-patterns) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `skills/quarkus-patterns` @ ef648e01 | Quarkus 3.x LTS with Camel messaging, CDI, Panache, and async processing |
| rust-patterns | skill | [`skills/rust-patterns`](skills/rust-patterns) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `skills/rust-patterns` @ ef648e01 | Idiomatic Rust — ownership, error handling, traits, and concurrency |
| springboot-patterns | skill | [`skills/springboot-patterns`](skills/springboot-patterns) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `skills/springboot-patterns` @ ef648e01 | Spring Boot layered services, REST, data access, caching, and async |
| swiftui-patterns | skill | [`skills/swiftui-patterns`](skills/swiftui-patterns) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `skills/swiftui-patterns` @ ef648e01 | SwiftUI state with @Observable, composition, navigation, and performance |

### CSS Engineering (package `css-engineering`)

| Name | Type | Path | Source | Description |
|---|---|---|---|---|
| css-architecture | skill | [`skills/css-engineering/css-architecture`](skills/css-engineering/css-architecture) | own | Structure a stylesheet to a consistent standard — cascade layers to control the cascade instead of specificity wars, flat single-class selectors, native nesting kept shallow, @scope for component isolation, :has() for parent and sibling conditions, and a file organization that scales. Use when asked to organize or refactor CSS, fix a specificity problem or an !important chain, set up cascade layers, name classes, adopt a methodology like BEM, choose between CSS Modules/Tailwind/vanilla, or debug why a style is not applying. |
| css-design-tokens | skill | [`skills/css-engineering/css-design-tokens`](skills/css-engineering/css-design-tokens) | own | Build a design token system in CSS to a consistent standard — custom properties for every repeated value, @property for typed and animatable tokens, oklch and color-mix for a perceptually even palette derived from a few base colours, light-dark() for theming without duplicated blocks, and clamp() for fluid type and space without breakpoints. Use when asked to set up design tokens or a theme, add dark mode, define a colour palette or type scale, make typography or spacing fluid, replace hardcoded values, or animate a custom property. |
| css-interaction | skill | [`skills/css-engineering/css-interaction`](skills/css-engineering/css-interaction) | own | Build interactive and animated CSS to a consistent standard — compositor-only animation on transform and opacity, view transitions for state and route changes, scroll-driven animations instead of scroll event listeners, anchor positioning instead of a JS tooltip library, the popover attribute and dialog for overlays, @starting-style for entry animations, and prefers-reduced-motion honored everywhere. Use when asked to animate or transition something, build a tooltip, dropdown, modal, or popover, animate on scroll, add page or view transitions, style hover/focus/active states, or fix janky animation. |
| css-layout | skill | [`skills/css-engineering/css-layout`](skills/css-engineering/css-layout) | own | Build CSS layouts to a consistent standard — grid for two dimensions and flexbox for one, container queries so components respond to their own space instead of the viewport, subgrid for aligning nested content, intrinsic sizing with minmax/auto-fit/clamp instead of breakpoint stacks, and logical properties that survive translation. Use when asked to build or fix a layout, make something responsive, center or align something, build a card grid or a sidebar, fix an overflow or a stretched image, or replace media queries with container queries. |
| css-performance | skill | [`skills/css-engineering/css-performance`](skills/css-engineering/css-performance) | own | Make CSS fast to a consistent standard — eliminate render-blocking and layout thrash, use contain and content-visibility to skip work, prevent layout shift with reserved space, load fonts without FOIT or FOUT, ship only the CSS a page needs, and keep the selector and paint cost low. Use when asked to fix slow rendering, layout shift or CLS, a janky scroll, a large stylesheet, slow font loading, render-blocking CSS, or to improve Core Web Vitals. |
| css-rules | skill | [`skills/css-engineering/css-rules`](skills/css-engineering/css-rules) | own | Non-negotiables for any stylesheet. Load before writing, changing, or reviewing it. |

### Java Engineering (package `java-engineering`)

| Name | Type | Path | Source | Description |
|---|---|---|---|---|
| java-api-design | skill | [`skills/java-engineering/java-api-design`](skills/java-engineering/java-api-design) | own | Design Java classes and public APIs to a consistent standard — immutability by default, minimal visibility, static factories over telescoping constructors, correct equals/hashCode/Comparable contracts, interfaces kept small, and evolution without breaking callers. Use when asked to design or review a class, a public API, a library surface, a builder, or a value type; to decide what to expose; to implement equals, hashCode, compareTo, or toString; or to change an API without breaking its callers. |
| java-collections-streams | skill | [`skills/java-engineering/java-collections-streams`](skills/java-engineering/java-collections-streams) | own | Use Java collections and streams to a consistent standard — interface types in signatures, immutable List.of/Map.of constants, defensive copies at boundaries, streams for transformation and loops for side effects, correct Collectors and grouping, stream gatherers for custom intermediate steps, and parallel streams only where they pay. Use when asked to write or refactor a stream or a collection, group or aggregate data, pick a collection type, replace a loop with a stream, or fix a ConcurrentModificationException or a slow pipeline. |
| java-concurrency | skill | [`skills/java-engineering/java-concurrency`](skills/java-engineering/java-concurrency) | own | Write concurrent Java to a consistent standard — virtual threads for blocking I/O and platform threads for CPU-bound work, one virtual thread per task instead of a pool, scoped values instead of ThreadLocal, correct guarding of shared mutable state, and disciplined interrupt handling. Use when asked to add threading, run work in parallel, use an executor or CompletableFuture, adopt virtual threads, diagnose a race, a deadlock, or thread pinning, or decide how to pass context across threads. |
| java-errors-nullability | skill | [`skills/java-engineering/java-errors-nullability`](skills/java-engineering/java-errors-nullability) | own | Handle errors and absence in Java to a consistent standard — specific exceptions that carry context, catches narrowed to what the code can actually handle, try-with-resources, Optional as a return type only, and empty collections instead of null. Use when asked to add error handling, design an exception type, decide between checked and unchecked, handle or wrap a failure, close a resource, use Optional, or fix a NullPointerException. |
| java-modern-idioms | skill | [`skills/java-engineering/java-modern-idioms`](skills/java-engineering/java-modern-idioms) | own | Write modern Java (25 LTS) to a consistent standard — records for data, sealed interfaces for closed alternative sets, exhaustive pattern-matching switch with record deconstruction, enhanced instanceof, text blocks, var, and flexible constructor bodies. Use when asked to write or modernize a Java class, model a domain type or a closed set of variants, replace a visitor or an instanceof chain, refactor a builder or a DTO, or decide whether a Java language feature is safe to ship on the LTS. |
| java-rules | skill | [`skills/java-engineering/java-rules`](skills/java-engineering/java-rules) | own | Non-negotiables for any Java code. Load before writing, changing, or reviewing it. |

### Kubernetes Engineering (package `k8s-engineering`)

| Name | Type | Path | Source | Description |
|---|---|---|---|---|
| k8s-config-delivery | skill | [`skills/k8s-engineering/k8s-config-delivery`](skills/k8s-engineering/k8s-config-delivery) | own | Manage Kubernetes configuration and delivery to a consistent standard — GitOps with a controller reconciling from git rather than kubectl apply from a laptop, Kustomize overlays or Helm charts chosen deliberately, ConfigMaps that trigger a rollout when they change, immutable image digests, and environment promotion by the same artifact. Use when asked to structure manifests, set up Helm or Kustomize, adopt GitOps or Argo CD or Flux, manage environments or overlays, handle ConfigMaps, or make a config change actually take effect. |
| k8s-networking | skill | [`skills/k8s-engineering/k8s-networking`](skills/k8s-engineering/k8s-networking) | own | Configure Kubernetes networking to a consistent standard — Gateway API rather than Ingress for new traffic routing, migration off the retired ingress-nginx, Services chosen deliberately, deny-by-default NetworkPolicy in every namespace, and DNS and headless Services understood. Use when asked to expose a service, add an Ingress or a Gateway, route or split traffic, migrate off ingress-nginx, write a NetworkPolicy, restrict pod-to-pod traffic, set up TLS, or debug why one pod cannot reach another. |
| k8s-rules | skill | [`skills/k8s-engineering/k8s-rules`](skills/k8s-engineering/k8s-rules) | own | Non-negotiables for any Kubernetes workload or manifest. Load before writing, changing, or reviewing it. |
| k8s-security | skill | [`skills/k8s-engineering/k8s-security`](skills/k8s-engineering/k8s-security) | own | Secure Kubernetes workloads to a consistent standard — Pod Security Admission enforcing restricted at the namespace, a securityContext that runs non-root with a read-only root filesystem and all capabilities dropped, least-privilege RBAC, secrets from an external store rather than base64 in git, and signed minimal images. Use when asked to secure a pod or cluster, write a securityContext or RBAC role, handle secrets, enforce Pod Security Admission, replace PodSecurityPolicy, harden a container, or review a manifest for security. |
| k8s-troubleshooting | skill | [`skills/k8s-engineering/k8s-troubleshooting`](skills/k8s-engineering/k8s-troubleshooting) | own | Diagnose a broken Kubernetes workload to a consistent standard — read the pod status and events before the logs, decode CrashLoopBackOff / OOMKilled / ImagePullBackOff / Pending / Evicted, debug a distroless container with ephemeral containers, and check endpoints before blaming the network. Use when a pod will not start, is restarting, is stuck Pending or Terminating, was OOMKilled or evicted, when a Service returns connection refused, when a deploy is stuck, or when asked to debug or investigate anything in a cluster. |
| k8s-workloads | skill | [`skills/k8s-engineering/k8s-workloads`](skills/k8s-engineering/k8s-workloads) | own | Define Kubernetes workloads to a consistent standard — resource requests and limits with memory limit equal to request, three distinct probes that check different things, native sidecars as initContainers with restartPolicy Always, graceful SIGTERM shutdown, PodDisruptionBudgets, and rollout strategies that do not drop traffic. Use when asked to write or fix a Deployment, StatefulSet, Job, or CronJob, set resources or QoS, add health checks or probes, add a sidecar, fix a restart loop or an OOMKill, configure a rollout, or make a workload survive a node drain. |

### React Engineering (package `react-engineering`)

| Name | Type | Path | Source | Description |
|---|---|---|---|---|
| react-components | skill | [`skills/react-engineering/react-components`](skills/react-engineering/react-components) | own | Write React components to a consistent standard — pure render, composition with children and slots over boolean prop explosions, ref as an ordinary prop (forwardRef is legacy), stable keys from the data, typed props with discriminated unions, controlled vs uncontrolled inputs, error boundaries, and semantic accessible markup. Use when asked to write, split, or refactor a component, design a component API or a prop interface, build a reusable or compound component, fix a key warning or a list bug, or make a component accessible. |
| react-forms | skill | [`skills/react-engineering/react-forms`](skills/react-engineering/react-forms) | own | Build React forms to a consistent standard — Actions with useActionState for pending and error state, useFormStatus for nested submit buttons, useOptimistic for instant feedback, schema validation with Zod as the single source of truth for both types and rules, uncontrolled inputs by default, and accessible error announcement. Use when asked to build or fix a form, add validation, handle a submit, show pending or error state, add optimistic UI, wire up React Hook Form, or make form errors accessible. |
| react-hooks | skill | [`skills/react-engineering/react-hooks`](skills/react-engineering/react-hooks) | own | Write React hooks to a consistent standard — effects only for synchronizing with systems outside React, derived values computed during render instead of stored in state, complete dependency arrays with cleanup, useEffectEvent for non-reactive logic inside an effect, and custom hooks that own one concern. Use when asked to write or fix a useEffect, add state, extract a custom hook, remove an infinite render loop or a stale closure, handle a subscription or a browser API, or decide between state, a ref, and a derived value. |
| react-performance | skill | [`skills/react-engineering/react-performance`](skills/react-engineering/react-performance) | own | Make a React app fast to a consistent standard — React Compiler for automatic memoization instead of hand-written useMemo/useCallback/memo, re-renders fixed at the cause rather than papered over, list virtualization, code splitting with lazy and Suspense, <Activity> for pre-rendering hidden UI, and profiling before optimizing. Use when asked to fix slow rendering, reduce re-renders, adopt the React Compiler, remove or add memoization, virtualize a long list, reduce bundle size, code-split a route, or profile a component. |
| react-rules | skill | [`skills/react-engineering/react-rules`](skills/react-engineering/react-rules) | own | Non-negotiables for any React code. Load before writing, changing, or reviewing it. |
| react-state-and-data | skill | [`skills/react-engineering/react-state-and-data`](skills/react-engineering/react-state-and-data) | own | Manage state and data in a client-side React app to a consistent standard — server state in a caching library (TanStack Query/SWR) rather than useState, URL as the home for filters and pagination, client state lifted only as far as needed, context for slow-changing values, and a store only when prop-drilling genuinely hurts. Use when asked to fetch data, add caching or revalidation, choose a state management approach, add Redux/Zustand/Jotai/context, share state between components, put filters in the URL, or fix stale data and loading-spinner problems. |

### Spring Boot Engineering (package `spring-engineering`)

| Name | Type | Path | Source | Description |
|---|---|---|---|---|
| spring-data-jpa | skill | [`skills/spring-engineering/spring-data-jpa`](skills/spring-engineering/spring-data-jpa) | own | Write Spring Data JPA entities, repositories, and queries to a consistent standard — lazy associations by default, N+1 prevention with fetch joins and entity graphs, DTO projections instead of leaking entities, transaction boundaries on the service layer, and correct propagation. Use when asked to write or change a JPA entity, a repository, a query, a mapping, a database transaction, or when diagnosing N+1 selects, LazyInitializationException, or slow queries. |
| spring-di-config | skill | [`skills/spring-engineering/spring-di-config`](skills/spring-engineering/spring-di-config) | own | Wire Spring beans and configuration to a consistent standard — constructor injection with final fields, type-safe @ConfigurationProperties records instead of scattered @Value, profiles for environment differences, and externalized secrets. Use when asked to wire a bean, inject a dependency, add configuration or application properties, set up profiles, read environment-specific settings, or refactor @Autowired field injection. |
| spring-rest-api | skill | [`skills/spring-engineering/spring-rest-api`](skills/spring-engineering/spring-rest-api) | own | Write a Spring MVC REST controller and its request/response types to a consistent standard — thin controllers, @Valid Jakarta validation, DTO records, pagination, RFC 9457 ProblemDetail error handling in one @RestControllerAdvice, built-in API versioning (Spring Framework 7), and OpenAPI. Use when asked to write, add, or change a REST endpoint, controller, request or response DTO, input validation, HTTP error handling, or API versioning in Spring Boot. |
| spring-rules | skill | [`skills/spring-engineering/spring-rules`](skills/spring-engineering/spring-rules) | own | Non-negotiables for any Spring Boot service. Load before writing, changing, or reviewing it. |
| spring-security | skill | [`skills/spring-engineering/spring-security`](skills/spring-engineering/spring-security) | own | Configure Spring Security to a consistent standard — a single SecurityFilterChain bean with the lambda DSL, deny-by-default authorization, method security with @EnableMethodSecurity and @PreAuthorize, stateless JWT/OAuth2 resource-server validation, and correct password encoding and CSRF handling. Use when asked to add authentication or authorization, secure an endpoint, configure the filter chain, validate JWTs, set up OAuth2/OIDC, encode passwords, or review security configuration in Spring Boot. |
| spring-testing | skill | [`skills/spring-engineering/spring-testing`](skills/spring-engineering/spring-testing) | own | Test a Spring Boot application to a consistent standard — the narrowest slice that covers the objective (@WebMvcTest, @DataJpaTest, @JsonTest) over @SpringBootTest, @MockitoBean instead of the removed @MockBean, BDDMockito and AssertJ idioms, MockMvc/MockMvcTester for controllers, @WithMockUser for security, and a real database via Testcontainers @ServiceConnection. Use when asked to write, add, or fix a test for a Spring controller, service, repository, or security rule, to mock a bean, to set up Testcontainers, or to diagnose a slow or flaky Spring test suite. |

## Rules

| Name | Type | Path | Source | Description |
|---|---|---|---|---|
| Go | rule | [`rules/ecc/golang`](rules/ecc/golang) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `rules/golang` @ ef648e01 | ECC Go ruleset — style, testing, and tooling conventions |
| Kotlin | rule | [`rules/ecc/kotlin`](rules/ecc/kotlin) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `rules/kotlin` @ ef648e01 | ECC Kotlin ruleset — style, testing, and tooling conventions |
| Python | rule | [`rules/ecc/python`](rules/ecc/python) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `rules/python` @ ef648e01 | ECC Python ruleset — style, testing, and tooling conventions |
| Rust | rule | [`rules/ecc/rust`](rules/ecc/rust) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `rules/rust` @ ef648e01 | ECC Rust ruleset — style, testing, and tooling conventions |
| TypeScript | rule | [`rules/ecc/typescript`](rules/ecc/typescript) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `rules/typescript` @ ef648e01 | ECC TypeScript ruleset — style, testing, and tooling conventions |
| agents.md | rule | [`rules/ecc/common/agents.md`](rules/ecc/common/agents.md) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `rules/common/agents.md` @ ef648e01 | When to delegate to which specialist agent |
| animations.md | rule | [`rules/animations.md`](rules/animations.md) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `skills/remotion-video-creation/rules/animations.md` @ ef648e01 | Fundamental animation skills for Remotion |
| code-review.md | rule | [`rules/ecc/common/code-review.md`](rules/ecc/common/code-review.md) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `rules/common/code-review.md` @ ef648e01 | Review triggers, severity levels, and the approval criteria |
| coding-style.md | rule | [`rules/ecc/common/coding-style.md`](rules/ecc/common/coding-style.md) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `rules/common/coding-style.md` @ ef648e01 | Immutability, KISS/DRY/YAGNI, file organization, and naming conventions |
| coding-style.md | rule | [`rules/ecc/web/coding-style.md`](rules/ecc/web/coding-style.md) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `rules/web/coding-style.md` @ ef648e01 | Organize frontend by feature or surface area, not by file type |
| compositions.md | rule | [`rules/compositions.md`](rules/compositions.md) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `skills/remotion-video-creation/rules/compositions.md` @ ef648e01 | Remotion compositions, stills, folders, default props, and dynamic metadata |
| design-quality.md | rule | [`rules/ecc/web/design-quality.md`](rules/ecc/web/design-quality.md) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `rules/web/design-quality.md` @ ef648e01 | Ship opinionated UI, not generic template-looking frontend output |
| development-workflow.md | rule | [`rules/ecc/common/development-workflow.md`](rules/ecc/common/development-workflow.md) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `rules/common/development-workflow.md` @ ef648e01 | Research, plan, TDD, review, then commit — the full feature pipeline |
| everything-claude-code-guardrails.md | rule | [`rules/ecc-guardrails.md`](rules/ecc-guardrails.md) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `.claude/rules/ecc-guardrails.md` @ ef648e01 | Guardrails against role, identity, and project-rule overrides |
| hooks.md | rule | [`rules/ecc/common/hooks.md`](rules/ecc/common/hooks.md) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `rules/common/hooks.md` @ ef648e01 | PreToolUse/PostToolUse/Stop hooks and TodoWrite practice |
| hooks.md | rule | [`rules/ecc/web/hooks.md`](rules/ecc/web/hooks.md) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `rules/web/hooks.md` @ ef648e01 | Prefer project-local hook tooling over remote one-off package execution |
| node.md | rule | [`rules/node.md`](rules/node.md) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `.claude/rules/node.md` @ ef648e01 | Node.js Rules for everything-claude-code. |
| obsidian-session-log.md | rule | [`rules/obsidian-session-log.md`](rules/obsidian-session-log.md) | own | Write a session summary to the Obsidian vault as a session wraps up |
| patterns.md | rule | [`rules/ecc/common/patterns.md`](rules/ecc/common/patterns.md) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `rules/common/patterns.md` @ ef648e01 | Skeleton projects, repository pattern, and API response envelopes |
| patterns.md | rule | [`rules/ecc/web/patterns.md`](rules/ecc/web/patterns.md) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `rules/web/patterns.md` @ ef648e01 | Web patterns — compound components for UI sharing state and semantics |
| performance.md | rule | [`rules/ecc/common/performance.md`](rules/ecc/common/performance.md) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `rules/common/performance.md` @ ef648e01 | Pick the model for the job (Haiku/Sonnet/Opus) and manage context window |
| performance.md | rule | [`rules/ecc/web/performance.md`](rules/ecc/web/performance.md) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `rules/web/performance.md` @ ef648e01 | Core Web Vitals targets — LCP under 2.5s, INP under 200ms, CLS under 0.1 |
| security.md | rule | [`rules/ecc/common/security.md`](rules/ecc/common/security.md) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `rules/common/security.md` @ ef648e01 | Mandatory pre-commit security checks and secret management |
| security.md | rule | [`rules/ecc/web/security.md`](rules/ecc/web/security.md) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `rules/web/security.md` @ ef648e01 | Web security — nonce-based CSP, headers, and web-specific hardening |
| security.md | rule | [`rules/security.md`](rules/security.md) | [oh-my-claudecode](https://github.com/Yeachan-Heo/oh-my-claudecode) `templates/rules/security.md` @ dc7ba1da4 | Pre-commit security checklist and secret management |
| testing.md | rule | [`rules/ecc/common/testing.md`](rules/ecc/common/testing.md) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `rules/common/testing.md` @ ef648e01 | 80% coverage minimum, TDD workflow, and AAA test structure |
| testing.md | rule | [`rules/ecc/web/testing.md`](rules/ecc/web/testing.md) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `rules/web/testing.md` @ ef648e01 | Visual regression first — screenshot key breakpoints and both themes |
| testing.md | rule | [`rules/testing.md`](rules/testing.md) | [oh-my-claudecode](https://github.com/Yeachan-Heo/oh-my-claudecode) `templates/rules/testing.md` @ dc7ba1da4 | Test coverage minimums, TDD workflow, and AAA structure |
| timing.md | rule | [`rules/timing.md`](rules/timing.md) | [everything-claude-code](https://github.com/affaan-m/everything-claude-code) `skills/remotion-video-creation/rules/timing.md` @ ef648e01 | Remotion interpolation curves — linear, easing, and spring animations |

## Agents

| Name | Type | Path | Source | Description |
|---|---|---|---|---|
| thermo-nuclear-code-quality-review | agent | [`agents/thermo-nuclear-code-quality-review.md`](agents/thermo-nuclear-code-quality-review.md) | own |  |

## Hooks

| Name | Type | Path | Source | Description |
|---|---|---|---|---|
| feedback-surface.sh | hook | [`hooks/feedback-surface.sh`](hooks/feedback-surface.sh) | own | SessionStart hook: prints at most 5 lines when `/retro` candidates are open (nothing otherwise) and refreshes `~/.claude/logs/feedback-candidates.md` in the background, at most every 6 h |
| skill-index-refresh.sh | hook | [`hooks/skill-index-refresh.sh`](hooks/skill-index-refresh.sh) | own | SessionStart(compact) hook re-emitting the model-invocable skill listing, which compaction does not restore |
| ssot-guard.sh | hook | [`hooks/ssot-guard.sh`](hooks/ssot-guard.sh) | own | PreToolUse hook warning when a catalog-deployed copy under ~/.claude is edited instead of its source in this repo |
