# Engineering Workflow

Rows 13+ were folded in from the former `matt-pocock.md` source bucket (skills from
`repos/skills/skills/`). Whys for the folded rows are brief functional summaries — refine
against each skill's `SKILL.md` when convenient. Skills already tracked in other categories
(`tdd`, `migrate-to-shoehorn` → testing; `writing-fragments`, `edit-article` → content-writing;
`teach`, `grilling` → productivity) were not duplicated here.

| # | Skill | Why | Source | Path | Status |
|---|---|---|---|---|---|
| 1 | diagnosing-bugs | Disciplined bug diagnosis loop — the most repeatable debugging workflow: reproduce → minimise → hypothesise → instrument → fix | skills | `repos/skills/skills/engineering/diagnosing-bugs/` | installed |
| 2 | karpathy-guidelines | Behavioral guidelines to prevent the most common LLM coding mistakes — surgical changes, surface assumptions, no overcomplication | other-skills | `repos/other-skills/SKILL.md` | installed |
| 3 | improve-codebase-architecture | Systematic architecture improvement — finds consolidation opportunities, tightens coupling, improves testability | skills | `repos/skills/skills/engineering/improve-codebase-architecture/` | installed |
| 4 | architecture-decision-records | ADR creation and maintenance — the cheapest way to prevent revisiting the same architectural decisions | ECC | `repos/everything-claude-code/skills/architecture-decision-records/` | installed |
| 5 | codebase-onboarding | Structured onboarding to an unfamiliar codebase — maps architecture, conventions, and key flows quickly | ECC | `repos/everything-claude-code/skills/codebase-onboarding/` | installed |
| 6 | best-practices | The six-cut kernel (read first, write second, verify third) — a runnable loop for any non-trivial multi-file diff | best-practices | `repos/best-practices/SKILL.md` | installed |
| 7 | verify | Verifies a change really works before claiming completion — the cheapest possible false-completion guard | oh-my-claudecode | `repos/oh-my-claudecode/skills/verify/` | installed |
| 8 | lfg | Full hands-off engineering pipeline from planning through a green PR — the most complete orchestration skill here | compound-engineering | `repos/compound-engineering-plugin/skills/lfg/` | not-installed |
| 9 | ce-code-review | Structured code review for bugs, regressions, tests, and standards — a second lens before every PR | compound-engineering | `repos/compound-engineering-plugin/skills/ce-code-review/` | not-installed |
| 10 | orch-add-feature | Orchestrates a brand-new feature end to end — research, plan, TDD, review, gated commit | ECC | `repos/everything-claude-code/skills/orch-add-feature/` | not-installed |
| 11 | refactoring-pass | Small-step, behavior-preserving refactor discipline distilled from Fowler's Refactoring — no equivalent existed in the catalog before | agent-rules-books (adapted) | `custom/skills/refactoring-pass/` | installed |
| 12 | legacy-code-changes | Control-before-design discipline for touching untested/legacy code, distilled from Feathers' Working Effectively with Legacy Code — seams, characterization tests, sprout/wrap methods | agent-rules-books (adapted) | `custom/skills/legacy-code-changes/` | installed |
| 13 | triage | Rapidly triages a bug or issue to locate the right code and a reproduction before diving in | skills | `repos/skills/skills/engineering/triage/` | installed |
| 14 | prototype | Spikes a throwaway prototype to de-risk an approach before committing to real implementation | skills | `repos/skills/skills/engineering/prototype/` | installed |
| 15 | grill-with-docs | Interrogates a plan against fetched documentation — grounds design decisions in real API behavior | skills | `repos/skills/skills/engineering/grill-with-docs/` | installed |
| 16 | setup-matt-pocock-skills | Installer/bootstrapper for the Matt Pocock skill set | skills | `repos/skills/skills/engineering/setup-matt-pocock-skills/` | installed |
| 17 | code-review | Matt Pocock's structured code-review pass | skills | `repos/skills/skills/engineering/code-review/` | installed |
| 18 | ask-matt | Answers engineering questions in Matt Pocock's opinionated style | skills | `repos/skills/skills/engineering/ask-matt/` | installed |
| 19 | codebase-design | Designs module/codebase structure before writing code — boundaries, layering, dependencies | skills | `repos/skills/skills/engineering/codebase-design/` | installed |
| 20 | domain-modeling | Models the problem domain into types and entities before implementation | skills | `repos/skills/skills/engineering/domain-modeling/` | installed |
| 21 | implement | Drives implementation from an agreed plan through to working code | skills | `repos/skills/skills/engineering/implement/` | installed |
| 22 | research | Structured technical research pass for an engineering question | skills | `repos/skills/skills/engineering/research/` | installed |
| 23 | resolving-merge-conflicts | Disciplined workflow for resolving merge conflicts safely | skills | `repos/skills/skills/engineering/resolving-merge-conflicts/` | installed |
| 24 | zoom-out | Steps back to reassess approach/architecture mid-task (removed upstream — vendored locally) | skills (vendored) | `custom/skills/zoom-out/` | installed |
| 25 | wayfinder | Navigates an unfamiliar codebase to find where a change belongs | skills | `repos/skills/skills/engineering/wayfinder/` | installed |
| 26 | wizard | Guided step-by-step workflow wizard for multi-step tasks | skills | `repos/skills/skills/in-progress/wizard/` | installed |
| 27 | scaffold-exercises | Scaffolds coding exercises / starter files | skills | `repos/skills/skills/misc/scaffold-exercises/` | installed |
| 28 | setup-pre-commit | Configures pre-commit hooks for a repo | skills | `repos/skills/skills/misc/setup-pre-commit/` | installed |
