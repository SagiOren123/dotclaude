# Engineering Workflow

| # | Skill | Why | Source | Path | Status |
|---|---|---|---|---|---|
| 1 | diagnosing-bugs | Disciplined bug diagnosis loop — the most repeatable debugging workflow: reproduce → minimise → hypothesise → instrument → fix (upstream renamed from `diagnose`) | skills | `repos/skills/skills/engineering/diagnosing-bugs/` | enabled |
| 2 | karpathy-guidelines | Behavioral guidelines to prevent the most common LLM coding mistakes — surgical changes, surface assumptions, no overcomplication | other-skills | `repos/other-skills/SKILL.md` | enabled |
| 3 | improve-codebase-architecture | Systematic architecture improvement — finds consolidation opportunities, tightens coupling, improves testability | skills | `repos/skills/skills/engineering/improve-codebase-architecture/` | enabled |
| 4 | architecture-decision-records | ADR creation and maintenance — the cheapest way to prevent revisiting the same architectural decisions | ECC | `repos/everything-claude-code/skills/architecture-decision-records/` | enabled |
| 5 | codebase-onboarding | Structured onboarding to an unfamiliar codebase — maps architecture, conventions, and key flows quickly | ECC | `repos/everything-claude-code/skills/codebase-onboarding/` | enabled |
| 6 | best-practices | The six-cut kernel (read first, write second, verify third) — a runnable loop for any non-trivial multi-file diff | best-practices | `repos/best-practices/SKILL.md` | enabled |
| 7 | verify | Verifies a change really works before claiming completion — the cheapest possible false-completion guard | oh-my-claudecode | `repos/oh-my-claudecode/skills/verify/` | enabled |
| 8 | lfg | Full hands-off engineering pipeline from planning through a green PR — the most complete orchestration skill here | compound-engineering | `repos/compound-engineering-plugin/skills/lfg/` | disabled |
| 9 | ce-code-review | Structured code review for bugs, regressions, tests, and standards — a second lens before every PR | compound-engineering | `repos/compound-engineering-plugin/skills/ce-code-review/` | disabled |
| 10 | orch-add-feature | Orchestrates a brand-new feature end to end — research, plan, TDD, review, gated commit | ECC | `repos/everything-claude-code/skills/orch-add-feature/` | disabled |
| 11 | refactoring-pass | Small-step, behavior-preserving refactor discipline distilled from Fowler's Refactoring — no equivalent existed in the catalog before | agent-rules-books (adapted) | `custom/skills/refactoring-pass/` | enabled |
| 12 | legacy-code-changes | Control-before-design discipline for touching untested/legacy code, distilled from Feathers' Working Effectively with Legacy Code — seams, characterization tests, sprout/wrap methods | agent-rules-books (adapted) | `custom/skills/legacy-code-changes/` | enabled |
